export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { MatchingEngine } from "@/lib/matching/engine";
import type { Vehicle, Wish } from "@/lib/supabase/types";

interface CronStats {
  wishes_processed: number;
  vehicles_scanned: number;
  new_matches: number;
  notifications_created: number;
  errors: string[];
}

/**
 * Verify CRON_SECRET from Authorization header
 */
function verifyCronSecret(request: NextRequest): boolean {
  const authHeader = request.headers.get("authorization");
  const expectedSecret = process.env.CRON_SECRET;

  if (!expectedSecret) {
    console.warn("CRON_SECRET not set in environment");
    return false;
  }

  return authHeader === `Bearer ${expectedSecret}`;
}

export async function GET(request: NextRequest) {
  // Verify cron secret
  if (!verifyCronSecret(request)) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const stats: CronStats = {
    wishes_processed: 0,
    vehicles_scanned: 0,
    new_matches: 0,
    notifications_created: 0,
    errors: [],
  };

  try {
    // Fetch all active wishes
    const { data: wishes, error: wishError } = await supabaseAdmin
      .from("wishes")
      .select("*")
      .eq("status", "active");

    if (wishError) {
      stats.errors.push(`Failed to fetch wishes: ${wishError.message}`);
      return NextResponse.json(stats, { status: 500 });
    }

    if (!wishes || wishes.length === 0) {
      return NextResponse.json({
        ...stats,
        message: "No active wishes to process",
      });
    }

    // Fetch all active vehicles
    const { data: vehicles, error: vehicleError } = await supabaseAdmin
      .from("vehicles")
      .select("*")
      .eq("disposition", "active");

    if (vehicleError) {
      stats.errors.push(`Failed to fetch vehicles: ${vehicleError.message}`);
      return NextResponse.json(stats, { status: 500 });
    }

    if (!vehicles || vehicles.length === 0) {
      return NextResponse.json({
        ...stats,
        message: "No active vehicles to match against",
      });
    }

    stats.wishes_processed = wishes.length;
    stats.vehicles_scanned = vehicles.length;

    // Run matching engine
    const engine = new MatchingEngine();
    const matches = engine.matchAll(
      wishes as Wish[],
      vehicles as Vehicle[]
    );

    // Process each match and group by wish for consolidated notifications
    const matchesByWish = new Map<string, { matches: typeof matches; userId: string; customerName: string }>();

    for (const match of matches) {
      try {
        // Check if this match already exists
        const { data: existingMatch } = await supabaseAdmin
          .from("wish_matches")
          .select("id, notified")
          .eq("wish_id", match.wish_id)
          .eq("vehicle_id", match.vehicle_id)
          .single();

        if (!existingMatch) {
          // Create new match record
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

          stats.new_matches++;

          // Group for consolidated notification
          if (!matchesByWish.has(match.wish_id)) {
            const { data: wish } = await supabaseAdmin
              .from("wishes")
              .select("user_id, customer_name")
              .eq("id", match.wish_id)
              .single();

            if (wish) {
              matchesByWish.set(match.wish_id, {
                matches: [],
                userId: wish.user_id,
                customerName: wish.customer_name,
              });
            }
          }

          const group = matchesByWish.get(match.wish_id);
          if (group) {
            group.matches.push(match);
          }
        }
      } catch (matchError) {
        stats.errors.push(
          `Error processing match ${match.wish_id}/${match.vehicle_id}: ${
            matchError instanceof Error ? matchError.message : String(matchError)
          }`
        );
      }
    }

    // Create ONE consolidated notification per wish
    for (const [wishId, group] of matchesByWish) {
      if (group.matches.length === 0) continue;

      const bestMatch = group.matches.reduce((best, m) =>
        m.match_score > best.match_score ? m : best
      );

      const notifType =
        bestMatch.match_type === "exact" ? "match_exact" :
        bestMatch.match_type === "close" ? "match_close" : "match_partial";

      const matchWord = group.matches.length === 1 ? "match" : "matches";

      const { error: notifError } = await supabaseAdmin
        .from("notifications")
        .insert({
          user_id: group.userId,
          wish_id: wishId,
          type: notifType,
          title: `${group.matches.length} potential ${matchWord} for ${group.customerName}`,
          body: `Found ${group.matches.length} inventory ${matchWord} — best is ${Math.round(bestMatch.match_score)}% match. Check the Matches tab for details.`,
          read_at: null,
        });

      if (!notifError) {
        stats.notifications_created++;
      } else {
        stats.errors.push(
          `Failed to create notification for wish ${wishId}: ${notifError.message}`
        );
      }
    }

    return NextResponse.json({
      ...stats,
      message: `Processed ${stats.wishes_processed} wishes against ${stats.vehicles_scanned} vehicles, found ${stats.new_matches} new matches`,
    });
  } catch (error) {
    stats.errors.push(
      `Fatal error: ${error instanceof Error ? error.message : String(error)}`
    );
    return NextResponse.json(stats, { status: 500 });
  }
}

/**
 * Also allow POST for manual triggering
 */
export async function POST(request: NextRequest) {
  return GET(request);
}
