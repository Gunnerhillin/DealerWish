export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { parseDeskLogCSV } from "@/lib/parsing/desk-log-parser";
import { extractPreferences } from "@/lib/parsing/preference-extractor";
import type { ParsedDeskLogRecord } from "@/lib/parsing/desk-log-parser";
import type { ExtractedPreference } from "@/lib/parsing/preference-extractor";

interface ProcessedRecord extends ParsedDeskLogRecord {
  extracted_preferences: ExtractedPreference[];
}

export async function POST(req: Request) {
  try {
    // 1. Get file from formData
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json(
        { error: "No file provided" },
        { status: 400 }
      );
    }

    if (!file.name.endsWith(".csv")) {
      return NextResponse.json(
        { error: "File must be a CSV" },
        { status: 400 }
      );
    }

    // 2. Read file as text
    const csvText = await file.text();

    // 3. Parse CSV
    const records = parseDeskLogCSV(csvText);

    if (records.length === 0) {
      return NextResponse.json(
        { error: "No valid records found in CSV" },
        { status: 400 }
      );
    }

    // 4. Create desk_log_imports record
    const { data: importRecord, error: importError } = await supabaseAdmin
      .from("desk_log_imports")
      .insert({
        file_name: file.name,
        total_records: records.length,
      })
      .select()
      .single();

    if (importError || !importRecord) {
      console.error("Error creating import record:", importError);
      return NextResponse.json(
        { error: "Failed to create import record" },
        { status: 500 }
      );
    }

    const importId = importRecord.id;

    // 5. Process each record: extract preferences from end_visit_note
    const processedRecords: ProcessedRecord[] = records.map((record) => ({
      ...record,
      extracted_preferences: extractPreferences(record.end_visit_note),
    }));

    // 6. Insert all desk_log_records with extracted_preferences as JSONB
    const recordsToInsert = processedRecords.map((record) => ({
      import_id: importId,
      autolead_id: record.autolead_id,
      full_name: record.full_name,
      vehicle_viewed: record.vehicle_viewed,
      vehicle_year: record.vehicle_year,
      vehicle_make: record.vehicle_make,
      vehicle_model: record.vehicle_model,
      lead_source: record.lead_source,
      lead_status: record.lead_status,
      trade_vehicle: record.trade_vehicle,
      end_visit_note: record.end_visit_note,
      extracted_preferences: record.extracted_preferences,
    }));

    const { data: insertedRecords, error: insertError } = await supabaseAdmin
      .from("desk_log_records")
      .insert(recordsToInsert)
      .select();

    if (insertError) {
      console.error("Error inserting records:", insertError);
      return NextResponse.json(
        { error: "Failed to insert records" },
        { status: 500 }
      );
    }

    const activeLeads = processedRecords.filter(
      (r) =>
        r.lead_status === "Active" ||
        r.lead_status === "Active Lead" ||
        (r.lead_status && r.lead_status.toLowerCase().includes("active"))
    );

    const recordsWithPrefs = processedRecords.filter(
      (r) => r.extracted_preferences && r.extracted_preferences.length > 0
    );

    // 7. Return summary with all records
    return NextResponse.json({
      import_id: importId,
      filename: file.name,
      total_records: records.length,
      active_leads: activeLeads.length,
      records_with_preferences: recordsWithPrefs.length,
      records: (insertedRecords || []).map((dbRecord: any) => ({
        id: dbRecord.id,
        autolead_id: dbRecord.autolead_id,
        full_name: dbRecord.full_name,
        vehicle_viewed: dbRecord.vehicle_viewed,
        vehicle_year: dbRecord.vehicle_year,
        vehicle_make: dbRecord.vehicle_make,
        vehicle_model: dbRecord.vehicle_model,
        lead_source: dbRecord.lead_source,
        lead_status: dbRecord.lead_status,
        trade_vehicle: dbRecord.trade_vehicle,
        end_visit_note: dbRecord.end_visit_note,
        salesperson: dbRecord.salesperson,
        extracted_preferences: dbRecord.extracted_preferences,
        is_active: activeLeads.some(
          (al) => al.autolead_id === dbRecord.autolead_id
        ),
      })),
    });
  } catch (error) {
    console.error("Unexpected error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
