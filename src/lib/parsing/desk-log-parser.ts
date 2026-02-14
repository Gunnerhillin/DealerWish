import Papa from "papaparse";

interface DeskLogCSVRow {
  Created?: string;
  AutoLeadVisitID?: string;
  AutoLeadID?: string;
  FullName?: string;
  Vehicle?: string;
  GlobalCustomerID?: string;
  CompanyName?: string;
  GlobalCustomerTypeID?: string;
  VisitEndTime?: string;
  VisitStartTime?: string;
  VisitResultID?: string;
  VisitEvents?: string;
  UserFirstName?: string;
  UserLastName?: string;
  BeBack?: string;
  HasFacePicture?: string;
  HasPictureAvailable?: string;
  LeadTypeID?: string;
  LeadSourceName?: string;
  LeadStatusTypeID?: string;
  LeadStatusTypeName?: string;
  LeadStatusName?: string;
  TradeVehicle?: string;
  FirstAtemptedContactUTC?: string;
  AutoLeadSaleNoteID?: string;
  SoldNote?: string;
  DealNumber?: string;
  SellingPrice?: string;
  FrontGross?: string;
  BackGross?: string;
  AutoLeadVisitEndReasonDescription?: string;
  EndVisitNote?: string;
  [key: string]: string | undefined;
}

export interface ParsedDeskLogRecord {
  created: string;
  autolead_id: string;
  full_name: string;
  vehicle_viewed: string; // e.g. "2026 GMC Sierra 1500 [N04283]"
  vehicle_year: number | null;
  vehicle_make: string | null;
  vehicle_model: string | null;
  lead_source: string;
  lead_status: string; // "Active", "Sold", "Lost"
  trade_vehicle: string;
  end_visit_note: string;
  salesperson: string; // UserFirstName + UserLastName
}

/**
 * Parse a vehicle string to extract year, make, and model
 * Pattern: "2026 GMC Sierra 1500 [N04283]"
 */
function parseVehicle(vehicleStr: string): {
  year: number | null;
  make: string | null;
  model: string | null;
} {
  if (!vehicleStr || vehicleStr.trim().length === 0) {
    return { year: null, make: null, model: null };
  }

  // Pattern: /^(\d{4})\s+(\S+)\s+(.+?)(?:\s*\[.*\])?$/
  const match = vehicleStr.trim().match(/^(\d{4})\s+(\S+)\s+(.+?)(?:\s*\[.*\])?$/);

  if (match) {
    const year = parseInt(match[1], 10);
    const make = match[2].trim();
    let model = match[3].trim();

    // Remove trailing bracket info if present
    model = model.replace(/\s*\[.*\]\s*$/, "").trim();

    return {
      year: isNaN(year) ? null : year,
      make: make || null,
      model: model || null,
    };
  }

  return { year: null, make: null, model: null };
}

/**
 * Parse a DeskLogExport.csv file and return structured records
 */
export function parseDeskLogCSV(csvText: string): ParsedDeskLogRecord[] {
  const results = Papa.parse<DeskLogCSVRow>(csvText, {
    header: true,
    dynamicTyping: false,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  if (results.errors.length > 0) {
    console.warn("CSV Parse Errors:", results.errors);
  }

  const records: ParsedDeskLogRecord[] = [];

  for (const row of results.data) {
    // Skip rows with empty FullName
    if (!row.FullName || row.FullName.trim().length === 0) {
      continue;
    }

    const { year, make, model } = parseVehicle(row.Vehicle || "");
    const salesperson = `${row.UserFirstName || ""} ${row.UserLastName || ""}`.trim();

    records.push({
      created: row.Created || "",
      autolead_id: row.AutoLeadID || "",
      full_name: row.FullName.trim(),
      vehicle_viewed: row.Vehicle || "",
      vehicle_year: year,
      vehicle_make: make,
      vehicle_model: model,
      lead_source: row.LeadSourceName || "",
      lead_status: row.LeadStatusTypeName || row.LeadStatusName || "",
      trade_vehicle: row.TradeVehicle || "",
      end_visit_note: row.EndVisitNote || "",
      salesperson: salesperson,
    });
  }

  return records;
}

/**
 * Filter records to only include active leads
 */
export function filterActiveLeads(records: ParsedDeskLogRecord[]): ParsedDeskLogRecord[] {
  return records.filter(
    (r) =>
      r.lead_status === "Active" ||
      r.lead_status === "Active Lead" ||
      (r.lead_status && r.lead_status.toLowerCase().includes("active"))
  );
}
