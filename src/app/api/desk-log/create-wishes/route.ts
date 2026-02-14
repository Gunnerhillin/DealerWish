export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { MatchingEngine } from "@/lib/matching/engine";
import type { Vehicle, Wish } from "@/lib/supabase/types";

interface IncomingRecord {
  id?: string;
  full_name: string;
  vehicle_viewed?: string;
  vehicle_year?: number | null;
  vehicle_make?: string | null;
  vehicle_model?: string | null;
  lead_source?: string;
  lead_status?: string;
  end_visit_note?: string;
  extracted_preferences?: Array<{
    type: string;
    value: string;
    confidence?: number;
  }>;
}

export async function POST(req: Request) {
  try {
    // Authenticate
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = user.id;
    const body = await req.json();
    const records: IncomingRecord[] = body.records || [];

    if (records.length === 0) {
      return NextResponse.json(
        { error: "No records provided" },
        { status: 400 }
      );
    }

    let wishesCreated = 0;
    const createdWishIds: string[] = [];

    for (const record of records) {
      if (!record.full_name || record.full_name.trim().length === 0) continue;

      // Build wish fields from desk log record
      let make = record.vehicle_make || "";
      let model = record.vehicle_model || "";
      const yearMin = record.vehicle_year || null;

      // Supplement from extracted preferences
      if (record.extracted_preferences) {
        for (const pref of record.extracted_preferences) {
          if (pref.type === "make" && !make) make = pref.value;
          if (pref.type === "model" && !model) model = pref.value;
        }
      }

      const { data: wish, error: wishError } = await supabaseAdmin
        .from("wishes")
        .insert({
          user_id: userId,
          customer_name: record.full_name.trim(),
          make: make || "",
          model: model || "",
          year_min: yearMin,
          year_max: yearMin ? yearMin + 1 : null,
          source: "desk_log",
          status: "active",
          notes: record.end_visit_note || null,
        })
        .select("id")
        .single();

      if (wishError) {
        console.error("Failed to create wish for", record.full_name, wishError);
        continue;
      }

      if (wish) {
        createdWishIds.push(wish.id);
        wishesCreated++;

        // Link desk_log_record to the new wish
        if (record.id) {
          await supabaseAdmin
            .from("desk_log_records")
            .update({ wish_id: wish.id })
            .eq("id", record.id);
        }
      }
    }

    // --- Auto-match newly created wishes against inventory ---
    let matchesFound = 0;

    if (createdWishIds.length > 0) {
      const { data: vehicles } = await supabaseAdmin
        .from("vehicles")
        .select("*")
        .eq("disposition", "active");

      const { data: newWishes } = await supabaseAdmin
        .from("wishes")
        .select("*")
        .in("id", createdWishIds);

      if (vehicles && vehicles.length > 0 && newWishes && newWishes.length > 0) {
        const engine = new MatchingEngine();
        const matches = engine.matchAll(
          newWishes as Wish[],
          vehicles as Vehicle[]
        );

        // Group matches by wish_id for consolidated notifications
        const matchesByWish = new Map<string, typeof matches>();

        for (const match of matches) {
          // Avoid duplicates
          const { data: existing } = await supabaseAdmin
            .from("wish_matches")
            .select("id")
            .eq("wish_id", match.wish_id)
            .eq("vehicle_id", match.vehicle_id)
            .single();

          if (!existing) {
            await supabaseAdmin.from("wish_matches").insert({
              wish_id: match.wish_id,
              vehicle_id: match.vehicle_id,
              match_score: match.match_score,
              match_type: match.match_type,
              scoring_breakdown: match.scoring_breakdown,
              notified: false,
              email_sent: false,
              dismissed: false,
            });

            matchesFound++;

            // Group for consolidated notification
            if (!matchesByWish.has(match.wish_id)) {
              matchesByWish.set(match.wish_id, []);
            }
            matchesByWish.get(match.wish_id)!.push(match);
          }
        }

        // Create ONE consolidated notification per wish (not per match)
        for (const [wishId, wishMatches] of matchesByWish) {
          const wish = newWishes.find((w) => w.id === wishId);
          if (!wish) continue;

          const bestMatch = wishMatches.reduce((best, m) =>
            m.match_score > best.match_score ? m : best
          );

          const notifType =
            bestMatch.match_type === "exact" ? "match_exact" :
            bestMatch.match_type === "close" ? "match_close" : "match_partial";

          const matchWord = wishMatches.length === 1 ? "match" : "matches";

          await supabaseAdmin.from("notifications").insert({
            user_id: userId,
            wish_id: wishId,
            type: notifType,
            title: `${wishMatches.length} potential ${matchWord} for ${wish.customer_name}`,
            body: `Found ${wishMatches.length} inventory ${matchWord} — best is ${Math.round(bestMatch.match_score)}% match. Check the Matches tab for details.`,
            read_at: null,
          });
        }
      }
    }

    return NextResponse.json({
      success: true,
      created_count: wishesCreated,
      matches_found: matchesFound,
    });
  } catch (error) {
    console.error("Create wishes error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
