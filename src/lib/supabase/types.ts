export type Profile = {
  id: string;
  full_name: string;
  role: "admin" | "salesperson";
  dealership_name: string | null;
  created_at: string;
  updated_at: string;
};

export type Vehicle = {
  id: string;
  vin: string;
  stock_number: string;
  year: number;
  make: string;
  model: string;
  trim: string | null;
  price: number | null;
  mileage: number | null;
  body: string | null;
  color: string | null;
  vehicle_class: string | null;
  recall_status: "safe" | "pending" | "recalled" | null;
  disposition: "active" | "sold" | "archived" | null;
  fb_status: "not_posted" | "queued" | "posted" | "failed" | null;
  fb_posted_at: string | null;
  fb_queued_at: string | null;
  fb_listing_url: string | null;
  created_at: string;
  updated_at: string;
};

export type Wish = {
  id: string;
  user_id: string;
  customer_name: string;
  customer_phone: string | null;
  customer_email: string | null;
  make: string;
  model: string;
  year_min: number | null;
  year_max: number | null;
  mileage_max: number | null;
  budget_max: number | null;
  color_preference: string | null;
  body_type: string | null;
  notes: string | null;
  vehicle_condition: "new" | "used" | null;
  source: "manual" | "desk_log" | "crm" | null;
  status: "active" | "fulfilled" | "archived" | null;
  fulfilled_vehicle_id: string | null;
  fulfilled_at: string | null;
  sniped_by: string | null;
  sniped_at: string | null;
  original_user_id: string | null;
  created_at: string;
  updated_at: string;
};

export type WishMatch = {
  id: string;
  wish_id: string;
  vehicle_id: string;
  match_score: number;
  match_type: "perfect" | "good" | "fair" | "poor";
  scoring_breakdown: ScoringBreakdown;
  notified: boolean;
  email_sent: boolean;
  dismissed: boolean;
  created_at: string;
};

export type ScoringBreakdown = {
  make_score: number;
  model_score: number;
  year_score: number;
  mileage_score: number;
  price_score: number;
  color_score: number;
};

export type DeskLogImport = {
  id: string;
  user_id: string;
  file_name: string;
  total_records: number;
  active_leads: number;
  wishes_created: number;
  imported_at: string;
};

export type DeskLogRecord = {
  id: string;
  import_id: string;
  autolead_id: string;
  full_name: string;
  vehicle_viewed: string | null;
  vehicle_year: number | null;
  vehicle_make: string | null;
  vehicle_model: string | null;
  lead_source: string | null;
  lead_status: string | null;
  trade_vehicle: string | null;
  end_visit_note: string | null;
  extracted_preferences: ExtractedPreference[];
  wish_id: string | null;
  created_at: string;
};

export type ExtractedPreference = {
  type: "make" | "model" | "color" | "price_range" | "body_type" | "fuel_type" | "trim";
  value: string;
  confidence: number;
};

export type Notification = {
  id: string;
  user_id: string;
  wish_id: string | null;
  match_id: string | null;
  type: "match_found" | "match_exact" | "match_close" | "match_partial" | "vehicle_update" | "system" | "reminder" | "wish_created" | "desk_log_imported" | "lead_sniped";
  title: string;
  body: string;
  read_at: string | null;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, "created_at" | "updated_at">;
        Update: Partial<Omit<Profile, "id" | "created_at" | "updated_at">>;
      };
      vehicles: {
        Row: Vehicle;
        Insert: Omit<Vehicle, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<Vehicle, "id" | "created_at" | "updated_at">>;
      };
      wishes: {
        Row: Wish;
        Insert: Omit<Wish, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<Wish, "id" | "created_at" | "updated_at">>;
      };
      wish_matches: {
        Row: WishMatch;
        Insert: Omit<WishMatch, "id" | "created_at">;
        Update: Partial<Omit<WishMatch, "id" | "created_at">>;
      };
      desklog_imports: {
        Row: DeskLogImport;
        Insert: Omit<DeskLogImport, "id" | "imported_at">;
        Update: Partial<Omit<DeskLogImport, "id" | "imported_at">>;
      };
      desklog_records: {
        Row: DeskLogRecord;
        Insert: Omit<DeskLogRecord, "id" | "created_at">;
        Update: Partial<Omit<DeskLogRecord, "id" | "created_at">>;
      };
      notifications: {
        Row: Notification;
        Insert: Omit<Notification, "id" | "created_at">;
        Update: Partial<Omit<Notification, "id" | "created_at">>;
      };
    };
    Views: {};
    Functions: {};
    Enums: {};
  };
};
