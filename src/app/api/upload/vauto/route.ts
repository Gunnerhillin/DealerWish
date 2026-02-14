export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import pdfParse from "pdf-parse";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { MatchingEngine } from "@/lib/matching/engine";
import type { Vehicle, Wish } from "@/lib/supabase/types";

interface VehicleRecord {
  vin: string;
  stock_number: string;
  year: number;
  make: string;
  model: string;
  trim?: string;
  price?: number;
  mileage?: number;
  color?: string;
}

interface VAutoSyncStats {
  added: number;
  updated: number;
  marked_sold: number;
  matches_found: number;
}

/**
 * Parse vehicle records from vAuto Pricing PDF text.
 *
 * The PDF format is a multi-line block per vehicle:
 *   <Year> <Make> <Model> <Trim>
 *   Stock #:<stock>
 *   VIN:<vin>                  (VIN may wrap across lines)
 *   Class:<class>
 *   Recall Status:<status>     (optional)
 *   Body:<body>
 *   Color:<color>              (optional, may span multiple lines)
 *   $<price>                   (optional)
 *   <date>                     (optional)
 *   <mileage>                  (last number before next vehicle block)
 */
function parseVAutoText(text: string): VehicleRecord[] {
  const vehicles: VehicleRecord[] = [];

  // Normalize line endings
  const lines = text.replace(/\r\n/g, "\n").split("\n");

  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();

    // Look for a line starting with a 4-digit year (vehicle title line)
    const titleMatch = line.match(/^(\d{4})\s+(.+)$/);
    if (!titleMatch) {
      i++;
      continue;
    }

    const year = parseInt(titleMatch[1], 10);
    if (year < 1990 || year > 2030) {
      i++;
      continue;
    }

    const titleRest = titleMatch[2].trim();

    // Parse make, model, and trim from the title
    // The first word is the make, rest is model+trim
    const titleParts = titleRest.split(/\s+/);
    let make = titleParts[0] || "";
    let modelAndTrim = titleParts.slice(1).join(" ");

    // Some makes are two words (e.g., "Land Rover")
    // But in this dealership data, makes are single words
    // Model is typically the second word, trim is the rest
    const modelParts = modelAndTrim.split(/\s+/);
    let model = modelParts[0] || "";
    let trim = modelParts.slice(1).join(" ") || undefined;

    // Now scan the following lines for Stock, VIN, Body, Color, Price, Mileage
    let stockNumber = "";
    let vin = "";
    let color: string | undefined;
    let price: number | undefined;
    let mileage: number | undefined;

    i++;
    // Scan up to ~20 lines for this vehicle's data
    const scanLimit = Math.min(i + 25, lines.length);
    while (i < scanLimit) {
      const l = lines[i].trim();

      // Stock number
      if (l.startsWith("Stock #:") || l.startsWith("Stock#:")) {
        stockNumber = l.replace(/Stock\s*#:\s*/, "").trim();
        i++;
        continue;
      }

      // VIN (may wrap across lines — VIN is always 17 alphanumeric chars)
      if (l.startsWith("VIN:")) {
        let vinRaw = l.replace(/VIN:\s*/, "").trim();
        // VIN might be split across this line and next
        // Remove all whitespace/newlines and check length
        vinRaw = vinRaw.replace(/\s+/g, "");
        while (vinRaw.length < 17 && i + 1 < scanLimit) {
          const nextLine = lines[i + 1].trim();
          // If the next line looks like it continues the VIN (short, alphanumeric)
          if (nextLine.length <= 5 && /^[A-HJ-NPR-Z0-9]+$/i.test(nextLine)) {
            vinRaw += nextLine;
            i++;
          } else {
            break;
          }
        }
        vin = vinRaw.toUpperCase().replace(/\s+/g, "");
        i++;
        continue;
      }

      // Body type (skip, we don't store it from the PDF)
      if (l.startsWith("Body:")) {
        i++;
        continue;
      }

      // Color (may span multiple lines like "Billet Silver\nMetallic\nClearcoat")
      if (l.startsWith("Color:")) {
        let colorVal = l.replace(/Color:\s*/, "").trim();
        // Peek at next lines for continuation (not a known field prefix, not a price, not a number)
        while (i + 1 < scanLimit) {
          const nextLine = lines[i + 1].trim();
          if (
            nextLine &&
            !nextLine.startsWith("Stock") &&
            !nextLine.startsWith("VIN") &&
            !nextLine.startsWith("Class") &&
            !nextLine.startsWith("Body") &&
            !nextLine.startsWith("Color") &&
            !nextLine.startsWith("Recall") &&
            !nextLine.startsWith("$") &&
            !nextLine.match(/^\d{1,3}(,\d{3})*$/) &&
            !nextLine.match(/^\d{1,2}\/\d{1,2}\/\d{4}/) &&
            !nextLine.match(/^\d{4}\s+\w/) &&
            !nextLine.startsWith("©") &&
            !nextLine.startsWith("Page ") &&
            !nextLine.startsWith("Make/Model") &&
            !nextLine.startsWith("http")
          ) {
            colorVal += " " + nextLine;
            i++;
          } else {
            break;
          }
        }
        color = colorVal;
        i++;
        continue;
      }

      // Price line: starts with $
      if (l.startsWith("$")) {
        const priceStr = l.replace(/[$,]/g, "");
        const priceNum = parseFloat(priceStr);
        if (!isNaN(priceNum)) {
          price = priceNum;
        }
        i++;
        continue;
      }

      // Skip class, recall status
      if (l.startsWith("Class:") || l.startsWith("Recall Status:")) {
        i++;
        continue;
      }

      // Date line — may have mileage concatenated like "2/12/2026139,965"
      const dateWithMileage = l.match(
        /^\d{1,2}\/\d{1,2}\/\d{4}(\d{1,3}(?:,\d{3})*)$/
      );
      if (dateWithMileage) {
        const mileageNum = parseInt(
          dateWithMileage[1].replace(/,/g, ""),
          10
        );
        if (!isNaN(mileageNum)) {
          mileage = mileageNum;
        }
        i++;
        break;
      }

      // Plain date line (no mileage attached)
      if (l.match(/^\d{1,2}\/\d{1,2}\/\d{4}$/)) {
        i++;
        continue;
      }

      // Mileage: a standalone number (possibly with commas), e.g. "139,965"
      if (l.match(/^\d{1,3}(,\d{3})*$/)) {
        const mileageNum = parseInt(l.replace(/,/g, ""), 10);
        if (!isNaN(mileageNum)) {
          mileage = mileageNum;
        }
        i++;
        // Mileage is typically the last field before the next vehicle
        break;
      }

      // If we hit a new vehicle title, page footer, or header, stop scanning
      if (
        l.match(/^\d{4}\s+\w/) ||
        l.startsWith("©") ||
        l.startsWith("Page ") ||
        l.startsWith("Make/Model") ||
        l.startsWith("Pricing (Default)")
      ) {
        break;
      }

      // Skip Class continuation lines (e.g. "Utility" after "Class:SUV, Compact Sport")
      i++;
    }

    // Validate: must have at least a VIN and stock number
    if (vin && vin.length >= 16 && stockNumber && make && model) {
      vehicles.push({
        vin,
        stock_number: stockNumber,
        year,
        make,
        model,
        trim: trim || undefined,
        price,
        mileage,
        color,
      });
    }
  }

  return vehicles;
}

export async function POST(request: NextRequest) {
  try {
    // Get authenticated user
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const userId = user.id;

    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json(
        { error: "Missing file" },
        { status: 400 }
      );
    }

    // Read and parse PDF
    const buffer = Buffer.from(await file.arrayBuffer());
    const pdfData = await pdfParse(buffer);

    // Parse vehicle records from PDF text
    const recordsToSync = parseVAutoText(pdfData.text);

    if (recordsToSync.length === 0) {
      return NextResponse.json(
        { error: "No vehicle records found in PDF" },
        { status: 400 }
      );
    }

    const stats: VAutoSyncStats = {
      added: 0,
      updated: 0,
      marked_sold: 0,
      matches_found: 0,
    };

    // Sync vehicles to database
    for (const record of recordsToSync) {
      // Check if vehicle exists by VIN
      const { data: existing } = await supabaseAdmin
        .from("vehicles")
        .select("id")
        .eq("vin", record.vin)
        .single();

      if (existing) {
        // Update existing vehicle
        await supabaseAdmin
          .from("vehicles")
          .update({
            stock_number: record.stock_number,
            year: record.year,
            make: record.make,
            model: record.model,
            trim: record.trim,
            price: record.price,
            mileage: record.mileage,
            color: record.color,
            disposition: "active",
            updated_at: new Date().toISOString(),
          })
          .eq("vin", record.vin);

        stats.updated++;
      } else {
        // Insert new vehicle
        await supabaseAdmin.from("vehicles").insert({
          vin: record.vin,
          stock_number: record.stock_number,
          year: record.year,
          make: record.make,
          model: record.model,
          trim: record.trim,
          price: record.price,
          mileage: record.mileage,
          color: record.color,
          disposition: "active",
        });

        stats.added++;
      }
    }

    // Fetch current active vehicles and active wishes for matching
    const { data: vehicles } = await supabaseAdmin
      .from("vehicles")
      .select("*")
      .eq("disposition", "active");

    const { data: wishes } = await supabaseAdmin
      .from("wishes")
      .select("*")
      .eq("status", "active")
      .eq("user_id", userId);

    // Run matching engine
    if (vehicles && wishes && wishes.length > 0) {
      const engine = new MatchingEngine();
      const matches = engine.matchAll(
        wishes as Wish[],
        vehicles as Vehicle[]
      );

      // Group new matches by wish for consolidated notifications
      const matchesByWish = new Map<string, typeof matches>();

      // Upsert wish_match records
      for (const match of matches) {
        // Check if this match already exists
        const { data: existingMatch } = await supabaseAdmin
          .from("wish_matches")
          .select("id")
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

          stats.matches_found++;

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

    return NextResponse.json({
      success: true,
      stats,
      message: `Synced ${stats.added} new vehicles, updated ${stats.updated}, found ${stats.matches_found} matches`,
    });
  } catch (error) {
    console.error("Vauto PDF parse error:", error);
    return NextResponse.json(
      { error: "Failed to process PDF" },
      { status: 500 }
    );
  }
}
