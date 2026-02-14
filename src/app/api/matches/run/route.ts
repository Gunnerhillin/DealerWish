export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { MatchingEngine } from "@/lib/matching/engine";
import type { Vehicle, Wish } from "@/lib/supabase/types";

/**
 * POST /api/matches/run
 * Manually trigger matching engine for the current user's active wishes
 * against all active inventory.
 */
export async function POST() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = user.id;

    // Fetch user's active wishes
    const { data: wishes, error: wishError } = await supabaseAdmin
      .from("wishes")
      .select("*")
      .eq("user_id", userId)
      .eq("status", "active");

    if (wishError) {
      return NextResponse.json(
        { error: "Failed to fetch wishes" },
        { status: 500 }
      );
    }

    if (!wishes || wishes.length === 0) {
      return NextResponse.json({
        success: true,
        wishes_scanned: 0,
        vehicles_scanned: 0,
        new_matches: 0,
        message: "No active wishes to match against",
      });
    }

    // Fetch all active vehicles
    const { data: vehicles, error: vehicleError } = await supabaseAdmin
      .from("vehicles")
      .select("*")
      .eq("disposition", "active");

    if (vehicleError) {
      return NextResponse.json(
        { error: "Failed to fetch vehicles" },
        { status: 500 }
      );
    }

    if (!vehicles || vehicles.length === 0) {
      return NextResponse.json({
        success: true,
        wishes_scanned: wishes.length,
        vehicles_scanned: 0,
        new_matches: 0,
        message: "No active vehicles in inventory",
      });
    }

    // Run matching engine
    const engine = new MatchingEngine();
    const matches = engine.matchAll(wishes as Wish[], vehicles as Vehicle[]);

    let newMatches = 0;
    const matchesByWish = new Map<string, typeof matches>();

    for (const match of matches) {
      // Check for existing match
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

        newMatches++;

        // Group for consolidated notification
        if (!matchesByWish.has(match.wish_id)) {
          matchesByWish.set(match.wish_id, []);
        }
        matchesByWish.get(match.wish_id)!.push(match);
      }
    }

    // Create ONE consolidated notification per wish
    for (const [wishId, wishMatches] of matchesByWish) {
      const wish = wishes.find((w) => w.id === wishId);
      if (!wish) continue;

      const bestMatch = wishMatches.reduce((best, m) =>
        m.match_score > best.match_score ? m : best
      );

      const notifType =
        bestMatch.match_type === "exact"
          ? "match_exact"
          : bestMatch.match_type === "close"
          ? "match_close"
          : "match_partial";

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

    return NextResponse.json({
      success: true,
      wishes_scanned: wishes.length,
      vehicles_scanned: vehicles.length,
      new_matches: newMatches,
      message: `Scanned ${wishes.length} wishes against ${vehicles.length} vehicles — found ${newMatches} new matches`,
    });
  } catch (error) {
    console.error("Run matching error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
