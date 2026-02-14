export interface ExtractedPreference {
  type: "make" | "model" | "trim" | "color" | "price_range" | "body_type" | "fuel_type";
  value: string;
  confidence: number;
}

// Comprehensive make list for the dealership (GMC/Buick/Cadillac dealer + common trades)
const MAKES = [
  "GMC",
  "Buick",
  "Cadillac",
  "Chevrolet",
  "Ford",
  "Dodge",
  "Ram",
  "Toyota",
  "Honda",
  "Nissan",
  "Jeep",
  "Kia",
  "Hyundai",
  "Subaru",
  "BMW",
  "Mercedes",
  "Audi",
  "Lexus",
  "Tesla",
  "Chrysler",
];

// Model patterns - map of make -> common models
const MODELS: Record<string, string[]> = {
  GMC: [
    "Sierra",
    "Yukon",
    "Terrain",
    "Canyon",
    "Acadia",
    "Envista",
    "Denali",
    "AT4",
    "AT4X",
    "Hummer",
  ],
  Buick: ["Enclave", "Envista", "Encore", "Encore GX", "LaCrosse"],
  Cadillac: [
    "Escalade",
    "XT4",
    "XT5",
    "XT6",
    "CT4",
    "CT5",
    "Lyriq",
  ],
  Chevrolet: [
    "Silverado",
    "Tahoe",
    "Suburban",
    "Equinox",
    "Traverse",
    "Colorado",
    "Trailblazer",
    "Blazer",
    "Camaro",
    "Corvette",
    "Malibu",
    "Trax",
  ],
  Ford: [
    "F-150",
    "F-250",
    "F-350",
    "Explorer",
    "Expedition",
    "Bronco",
    "Ranger",
    "Escape",
    "Edge",
    "Mustang",
    "Flex",
  ],
  Dodge: ["Charger", "Challenger", "Durango"],
  Ram: ["1500", "2500", "3500"],
  Toyota: [
    "Tundra",
    "Tacoma",
    "4Runner",
    "Highlander",
    "RAV4",
    "Camry",
    "Corolla",
  ],
  Honda: ["Accord", "Civic", "CR-V", "Pilot", "Odyssey", "HR-V"],
  Nissan: ["Altima", "Maxima", "Rogue", "Murano", "Pathfinder", "Frontier"],
  Jeep: ["Wrangler", "Cherokee", "Grand Cherokee", "Compass", "Renegade"],
  Kia: ["Sorento", "Sportage", "Niro", "EV6", "Telluride"],
  Hyundai: ["Santa Fe", "Tucson", "Palisade", "Elantra", "Ioniq"],
  Subaru: ["Outback", "Legacy", "Crosstrek", "Forester", "Ascent"],
  BMW: ["3 Series", "5 Series", "X3", "X5", "M340i"],
  Mercedes: ["C-Class", "E-Class", "GLC", "GLE", "G-Class"],
  Audi: ["A4", "A6", "Q3", "Q5", "Q7"],
  Lexus: ["IS", "ES", "RX", "NX", "LX"],
  Tesla: ["Model 3", "Model Y", "Model S", "Model X"],
  Chrysler: ["300", "Pacifica"],
};

// Trim levels that appear in notes
const TRIMS = [
  "Denali",
  "AT4",
  "AT4X",
  "SLT",
  "SLE",
  "Elevation",
  "Limited",
  "Platinum",
  "Lariat",
  "XLT",
  "King Ranch",
  "Avenir",
  "Premium Luxury",
  "Sport",
  "TRD",
  "Trail Boss",
];

const COLORS: Record<string, string[]> = {
  red: ["red", "crimson", "cherry", "burgundy", "maroon"],
  blue: ["blue", "navy", "cobalt", "azure"],
  black: ["black", "ebony", "onyx", "midnight"],
  white: ["white", "pearl", "ivory", "summit white"],
  silver: ["silver", "metallic", "chrome", "pewter"],
  gray: ["gray", "grey", "charcoal", "graphite"],
  tan: ["tan", "beige", "sand", "gold", "bronze", "champagne"],
  green: ["green", "olive", "forest"],
};

const BODY_TYPES = [
  "truck",
  "sedan",
  "suv",
  "van",
  "coupe",
  "wagon",
  "hatchback",
  "minivan",
  "crossover",
];

const FUEL_TYPES = ["gas", "gasoline", "diesel", "electric", "hybrid", "ev"];

/**
 * Extract vehicle preferences from free-text notes
 */
export function extractPreferences(text: string): ExtractedPreference[] {
  if (!text || text.trim().length === 0) return [];

  const preferences: ExtractedPreference[] = [];
  const lowerText = text.toLowerCase();

  // 1. Extract makes (word boundary match)
  for (const make of MAKES) {
    if (new RegExp(`\\b${make}\\b`, "i").test(text)) {
      preferences.push({ type: "make", value: make, confidence: 0.95 });
    }
  }

  // 2. Extract models (check all makes' models)
  for (const [make, models] of Object.entries(MODELS)) {
    for (const model of models) {
      // Some models are numbers like "1500" - need word boundary
      const escaped = model.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (new RegExp(`\\b${escaped}\\b`, "i").test(text)) {
        preferences.push({ type: "model", value: model, confidence: 0.9 });
        // If we found a model, also infer the make if not already found
        if (!preferences.find((p) => p.type === "make" && p.value === make)) {
          preferences.push({ type: "make", value: make, confidence: 0.7 });
        }
      }
    }
  }

  // 3. Extract trims
  for (const trim of TRIMS) {
    if (new RegExp(`\\b${trim}\\b`, "i").test(text)) {
      preferences.push({ type: "trim", value: trim, confidence: 0.85 });
    }
  }

  // 4. Extract colors
  for (const [colorName, aliases] of Object.entries(COLORS)) {
    for (const alias of aliases) {
      if (new RegExp(`\\b${alias}\\b`, "i").test(text)) {
        preferences.push({ type: "color", value: colorName, confidence: 0.85 });
        break; // Only add each color once
      }
    }
  }

  // 5. Extract price ranges
  // Patterns: "under $40k", "under 40k", "less than $40,000", "budget is 35000", "around $30k"
  const pricePatterns = [
    /(?:under|less than|below|around|about|budget(?:\s+is)?)\s*\$?([\d,]+)\s*k\b/gi,
    /(?:under|less than|below|around|about|budget(?:\s+is)?)\s*\$?([\d,]+)(?:\s|$|\.)/gi,
  ];
  for (const pattern of pricePatterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      let amount = match[1].replace(/,/g, "");
      const num = parseInt(amount);
      // If it looks like "40k" shorthand (number < 1000), multiply by 1000
      if (num < 1000 && lowerText.includes("k")) {
        amount = String(num * 1000);
      } else if (num < 1000) {
        // "under 40" probably means 40k
        amount = String(num * 1000);
      }
      preferences.push({ type: "price_range", value: amount, confidence: 0.8 });
    }
  }

  // 6. Extract body types
  for (const bodyType of BODY_TYPES) {
    if (new RegExp(`\\b${bodyType}s?\\b`, "i").test(lowerText)) {
      preferences.push({ type: "body_type", value: bodyType, confidence: 0.85 });
    }
  }

  // 7. Extract fuel types
  for (const fuelType of FUEL_TYPES) {
    if (new RegExp(`\\b${fuelType}\\b`, "i").test(lowerText)) {
      const normalizedFuel =
        fuelType === "gas" || fuelType === "gasoline" ? "gasoline" : fuelType;
      preferences.push({
        type: "fuel_type",
        value: normalizedFuel,
        confidence: 0.85,
      });
    }
  }

  // Deduplicate: keep highest confidence for each type+value pair
  const deduped = new Map<string, ExtractedPreference>();
  for (const pref of preferences) {
    const key = `${pref.type}:${pref.value.toLowerCase()}`;
    const existing = deduped.get(key);
    if (!existing || pref.confidence > existing.confidence) {
      deduped.set(key, pref);
    }
  }

  return Array.from(deduped.values());
}

/**
 * Convert extracted preferences into a partial Wish object for auto-creation
 */
export function preferencesToWishDefaults(
  prefs: ExtractedPreference[],
  customerName: string,
  notes: string
): {
  customer_name: string;
  make?: string;
  model?: string;
  budget_max?: number;
  color_preference?: string;
  body_type?: string;
  notes: string;
} {
  const result: any = { customer_name: customerName, notes };

  const make = prefs.find((p) => p.type === "make" && p.confidence >= 0.9);
  if (make) result.make = make.value;

  const model = prefs.find((p) => p.type === "model" && p.confidence >= 0.85);
  if (model) result.model = model.value;

  const price = prefs.find((p) => p.type === "price_range");
  if (price) result.budget_max = parseInt(price.value);

  const color = prefs.find((p) => p.type === "color");
  if (color) result.color_preference = color.value;

  const body = prefs.find((p) => p.type === "body_type");
  if (body) result.body_type = body.value;

  return result;
}
