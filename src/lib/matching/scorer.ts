/**
 * Normalize a string by lowercasing, trimming, and removing extra spaces.
 */
export function normalizeString(str: string | null | undefined): string {
  if (!str) return "";
  return str.toLowerCase().trim().replace(/\s+/g, " ");
}

/**
 * Check if a vehicle year is within a desired range.
 * Returns { inRange: boolean, distance: number }
 * distance is 0 if in range, otherwise the years off the edge.
 */
export function yearInRange(
  vehicleYear: number | null | undefined,
  yearMin: number | null | undefined,
  yearMax: number | null | undefined
): { inRange: boolean; distance: number } {
  if (!vehicleYear) {
    return { inRange: false, distance: Infinity };
  }

  const min = yearMin ?? new Date().getFullYear();
  const max = yearMax ?? new Date().getFullYear();

  if (vehicleYear >= min && vehicleYear <= max) {
    return { inRange: true, distance: 0 };
  }

  if (vehicleYear < min) {
    return { inRange: false, distance: min - vehicleYear };
  }

  return { inRange: false, distance: vehicleYear - max };
}

/**
 * Check if vehicle price is within budget.
 * Returns { inBudget: boolean, overPercent: number }
 * overPercent is 0 if in budget, otherwise the percentage over.
 */
export function priceInBudget(
  vehiclePrice: number | null | undefined,
  budgetMax: number | null | undefined
): { inBudget: boolean; overPercent: number } {
  if (!vehiclePrice || !budgetMax) {
    return { inBudget: false, overPercent: 0 };
  }

  if (vehiclePrice <= budgetMax) {
    return { inBudget: true, overPercent: 0 };
  }

  const overPercent = (vehiclePrice - budgetMax) / budgetMax;
  return { inBudget: false, overPercent };
}

/**
 * Check if vehicle mileage is under the maximum.
 * Returns { underMax: boolean, overPercent: number }
 * overPercent is 0 if under, otherwise the percentage over.
 */
export function mileageUnderMax(
  vehicleMileage: number | null | undefined,
  mileageMax: number | null | undefined
): { underMax: boolean; overPercent: number } {
  if (!vehicleMileage || !mileageMax) {
    return { underMax: false, overPercent: 0 };
  }

  if (vehicleMileage <= mileageMax) {
    return { underMax: true, overPercent: 0 };
  }

  const overPercent = (vehicleMileage - mileageMax) / mileageMax;
  return { underMax: false, overPercent };
}

/**
 * Check if vehicle color matches a preference.
 * Supports partial matching (e.g., "silver" matches "Billet Silver Metallic").
 */
export function colorMatches(
  vehicleColor: string | null | undefined,
  preference: string | null | undefined
): boolean {
  if (!vehicleColor || !preference) {
    return false;
  }

  const vehicleColorLower = vehicleColor.toLowerCase().trim();
  const preferenceLower = preference.toLowerCase().trim();

  // Exact match
  if (vehicleColorLower === preferenceLower) {
    return true;
  }

  // Partial match (either contains the other)
  if (
    vehicleColorLower.includes(preferenceLower) ||
    preferenceLower.includes(vehicleColorLower)
  ) {
    return true;
  }

  return false;
}
