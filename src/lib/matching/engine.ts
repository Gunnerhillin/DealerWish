import type { Wish, Vehicle, ScoringBreakdown } from "@/lib/supabase/types";

export interface MatchResult {
  wish_id: string;
  vehicle_id: string;
  match_score: number;
  match_type: "exact" | "close" | "partial";
  scoring_breakdown: ScoringBreakdown;
}

export class MatchingEngine {
  /**
   * Main entry point: match all active wishes against a set of vehicles.
   * Returns top 10 matches per wish with scores >= 50.
   */
  matchAll(wishes: Wish[], vehicles: Vehicle[]): MatchResult[] {
    const results: MatchResult[] = [];

    for (const wish of wishes) {
      // Score all vehicles against this wish
      const wishMatches = vehicles
        .map((vehicle) => this.scoreMatch(wish, vehicle))
        .filter((match) => match.match_score >= 50)
        .sort((a, b) => b.match_score - a.match_score)
        .slice(0, 10);

      results.push(...wishMatches);
    }

    return results;
  }

  /**
   * Score a single wish against a single vehicle.
   * Returns a MatchResult with detailed scoring breakdown.
   *
   * Scoring breakdown (100 points total):
   * - MAKE (30 pts): exact match or no preference
   * - MODEL (20 pts): exact/partial match or no preference
   * - YEAR (15 pts): within range
   * - MILEAGE (15 pts): under max
   * - PRICE (15 pts): under budget
   * - COLOR (5 pts): matches preference
   *
   * Match types:
   * - exact: score >= 85 AND make matches AND model matches
   * - close: score >= 70
   * - partial: score >= 50
   */
  scoreMatch(wish: Wish, vehicle: Vehicle): MatchResult {
    const breakdown: ScoringBreakdown = {
      make_score: 0,
      model_score: 0,
      year_score: 0,
      mileage_score: 0,
      price_score: 0,
      color_score: 0,
    };

    // MAKE (30 pts max)
    if (wish.make) {
      const vehicleMake = vehicle.make ? vehicle.make.toLowerCase().trim() : "";
      const wishMake = wish.make.toLowerCase().trim();
      if (vehicleMake === wishMake) {
        breakdown.make_score = 30;
      } else {
        breakdown.make_score = 0;
      }
    } else {
      // No make specified in wish - don't penalize
      breakdown.make_score = 30;
    }

    // MODEL (20 pts max)
    if (wish.model) {
      const vehicleModel = vehicle.model ? vehicle.model.toLowerCase().trim() : "";
      const wishModel = wish.model.toLowerCase().trim();

      // Exact match or vehicle.model contains wish.model
      if (
        vehicleModel === wishModel ||
        vehicleModel.includes(wishModel) ||
        wishModel.includes(vehicleModel)
      ) {
        breakdown.model_score = 20;
      } else {
        // Try fuzzy match
        const similarity = this.stringSimilarity(vehicleModel, wishModel);
        if (similarity > 0.7) {
          breakdown.model_score = 12;
        } else {
          breakdown.model_score = 0;
        }
      }
    } else {
      // No model in wish - don't penalize
      breakdown.model_score = 20;
    }

    // YEAR (15 pts max)
    if (wish.year_min !== null && wish.year_min !== undefined) {
      const yearMin = wish.year_min;
      const yearMax = wish.year_max ?? new Date().getFullYear();
      const vehicleYear = vehicle.year;

      if (vehicleYear !== null && vehicleYear !== undefined) {
        if (vehicleYear >= yearMin && vehicleYear <= yearMax) {
          breakdown.year_score = 15;
        } else if (vehicleYear === yearMin - 1 || vehicleYear === yearMax + 1) {
          // Within 1 year of range
          breakdown.year_score = 10;
        } else if (vehicleYear === yearMin - 2 || vehicleYear === yearMax + 2) {
          // Within 2 years of range
          breakdown.year_score = 5;
        } else {
          breakdown.year_score = 0;
        }
      } else {
        breakdown.year_score = 0;
      }
    } else {
      // No year range specified
      breakdown.year_score = 15;
    }

    // MILEAGE (15 pts max)
    if (wish.mileage_max !== null && wish.mileage_max !== undefined) {
      const vehicleMileage = vehicle.mileage;
      const mileageMax = wish.mileage_max;

      if (vehicleMileage !== null && vehicleMileage !== undefined) {
        if (vehicleMileage <= mileageMax) {
          breakdown.mileage_score = 15;
        } else {
          const overPercent = (vehicleMileage - mileageMax) / mileageMax;
          if (overPercent <= 0.1) {
            // Up to 10% over
            breakdown.mileage_score = 10;
          } else if (overPercent <= 0.2) {
            // Up to 20% over
            breakdown.mileage_score = 5;
          } else {
            breakdown.mileage_score = 0;
          }
        }
      } else {
        breakdown.mileage_score = 0;
      }
    } else {
      // No max specified
      breakdown.mileage_score = 15;
    }

    // PRICE (15 pts max)
    if (wish.budget_max !== null && wish.budget_max !== undefined) {
      const vehiclePrice = vehicle.price;
      const budgetMax = wish.budget_max;

      if (vehiclePrice !== null && vehiclePrice !== undefined) {
        if (vehiclePrice <= budgetMax) {
          breakdown.price_score = 15;
        } else {
          const overPercent = (vehiclePrice - budgetMax) / budgetMax;
          if (overPercent <= 0.05) {
            // Up to 5% over
            breakdown.price_score = 10;
          } else if (overPercent <= 0.15) {
            // Up to 15% over
            breakdown.price_score = 5;
          } else {
            breakdown.price_score = 0;
          }
        }
      } else {
        breakdown.price_score = 0;
      }
    } else {
      // No budget specified
      breakdown.price_score = 15;
    }

    // COLOR (5 pts max)
    if (wish.color_preference) {
      if (
        vehicle.color &&
        this.colorMatches(vehicle.color, wish.color_preference)
      ) {
        breakdown.color_score = 5;
      } else {
        breakdown.color_score = 0;
      }
    } else {
      // No color preference - don't penalize
      breakdown.color_score = 5;
    }

    // Calculate total score
    const totalScore =
      breakdown.make_score +
      breakdown.model_score +
      breakdown.year_score +
      breakdown.mileage_score +
      breakdown.price_score +
      breakdown.color_score;

    // Determine match type
    let matchType: "exact" | "close" | "partial";
    if (
      totalScore >= 85 &&
      breakdown.make_score === 30 &&
      breakdown.model_score >= 12
    ) {
      matchType = "exact";
    } else if (totalScore >= 70) {
      matchType = "close";
    } else {
      matchType = "partial";
    }

    return {
      wish_id: wish.id,
      vehicle_id: vehicle.id,
      match_score: totalScore,
      match_type: matchType,
      scoring_breakdown: breakdown,
    };
  }

  /**
   * Calculate fuzzy string similarity using Levenshtein distance.
   * Returns a score between 0 and 1, where 1 is an exact match.
   */
  private stringSimilarity(a: string, b: string): number {
    const aLower = a.toLowerCase().trim();
    const bLower = b.toLowerCase().trim();

    if (aLower === bLower) return 1;
    if (!aLower || !bLower) return 0;

    const distance = this.levenshteinDistance(aLower, bLower);
    const maxLength = Math.max(aLower.length, bLower.length);
    return 1 - distance / maxLength;
  }

  /**
   * Calculate Levenshtein distance between two strings.
   */
  private levenshteinDistance(a: string, b: string): number {
    const matrix: number[][] = [];

    for (let i = 0; i <= b.length; i++) {
      matrix[i] = [i];
    }

    for (let j = 0; j <= a.length; j++) {
      matrix[0][j] = j;
    }

    for (let i = 1; i <= b.length; i++) {
      for (let j = 1; j <= a.length; j++) {
        if (b.charAt(i - 1) === a.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }

    return matrix[b.length][a.length];
  }

  /**
   * Check if vehicle color matches the preference.
   * Supports partial matching (e.g., "silver" matches "Billet Silver Metallic").
   */
  private colorMatches(vehicleColor: string, preference: string): boolean {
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
}
