import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

interface ScrapedVehicle {
  vin?: string;
  stock_number?: string;
  year: number;
  make: string;
  model: string;
  trim?: string;
  price?: number;
  mileage?: number;
  color?: string;
  body?: string;
  image_url?: string;
  detail_url?: string;
  condition: 'new' | 'used';
}

// Common Dealer.com API patterns
const DEALER_URL = 'https://www.newbybuick.com';
const ENDPOINTS = {
  used: [
    '/VehicleSearchResults?search=used',
    '/searchused.aspx',
    '/apis/widget/INVENTORY_LISTING_DEFAULT_AUTO_USED/getall',
  ],
  new: [
    '/VehicleSearchResults?search=new',
    '/searchnew.aspx',
    '/apis/widget/INVENTORY_LISTING_DEFAULT_AUTO_NEW/getall',
  ],
  all: [
    '/VehicleSearchResults?search=all',
    '/searchall.aspx',
  ],
};

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,application/json,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
  'Referer': DEALER_URL,
};

/**
 * Parse vehicle data from HTML content (Dealer.com format)
 */
function parseVehiclesFromHTML(html: string, condition: 'new' | 'used'): ScrapedVehicle[] {
  const vehicles: ScrapedVehicle[] = [];

  // Pattern 1: JSON-LD structured data (many dealer sites include this)
  const jsonLdPattern = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi;
  let jsonMatch;
  while ((jsonMatch = jsonLdPattern.exec(html)) !== null) {
    try {
      const data = JSON.parse(jsonMatch[1]);
      if (Array.isArray(data)) {
        for (const item of data) {
          if (item['@type'] === 'Car' || item['@type'] === 'Vehicle' || item['@type'] === 'Product') {
            const vehicle = parseJsonLdVehicle(item, condition);
            if (vehicle) vehicles.push(vehicle);
          }
        }
      } else if (data['@type'] === 'Car' || data['@type'] === 'Vehicle' || data['@type'] === 'ItemList') {
        if (data.itemListElement) {
          for (const item of data.itemListElement) {
            const vehicle = parseJsonLdVehicle(item.item || item, condition);
            if (vehicle) vehicles.push(vehicle);
          }
        } else {
          const vehicle = parseJsonLdVehicle(data, condition);
          if (vehicle) vehicles.push(vehicle);
        }
      }
    } catch {
      // Skip invalid JSON-LD
    }
  }

  // Pattern 2: Common HTML patterns for vehicle cards
  if (vehicles.length === 0) {
    // Match vehicle listing patterns: "2024 GMC Sierra 1500" etc.
    const vehicleCardPattern = /data-vin="([^"]*)"[^>]*>[\s\S]*?(\d{4})\s+([\w]+)\s+([\w\s]+?)(?:\s+(?:Stock|Stk)\s*#?\s*(\w+))?[\s\S]*?(?:\$\s*)([\d,]+)/gi;
    let cardMatch;
    while ((cardMatch = vehicleCardPattern.exec(html)) !== null) {
      const [, vin, year, make, model, stock, price] = cardMatch;
      vehicles.push({
        vin: vin || undefined,
        stock_number: stock || undefined,
        year: parseInt(year, 10),
        make: make.trim(),
        model: model.trim(),
        price: price ? parseInt(price.replace(/,/g, ''), 10) : undefined,
        condition,
      });
    }
  }

  // Pattern 3: Try to find vehicle data in script tags (window.__INITIAL_STATE__ etc.)
  if (vehicles.length === 0) {
    const statePatterns = [
      /window\.__INITIAL_STATE__\s*=\s*({[\s\S]*?});\s*<\/script>/i,
      /window\.DDC\s*=\s*({[\s\S]*?});\s*<\/script>/i,
      /"inventory"\s*:\s*\[([\s\S]*?)\]/i,
      /"vehicles"\s*:\s*\[([\s\S]*?)\]/i,
    ];

    for (const pattern of statePatterns) {
      const stateMatch = pattern.exec(html);
      if (stateMatch) {
        try {
          const text = stateMatch[1];
          // Try to extract individual vehicle objects
          const vehicleObjPattern = /\{[^{}]*"year"\s*:\s*(\d{4})[^{}]*"make"\s*:\s*"([^"]+)"[^{}]*"model"\s*:\s*"([^"]+)"[^{}]*\}/gi;
          let vMatch;
          while ((vMatch = vehicleObjPattern.exec(text)) !== null) {
            vehicles.push({
              year: parseInt(vMatch[1], 10),
              make: vMatch[2],
              model: vMatch[3],
              condition,
            });
          }
        } catch {
          // Skip
        }
      }
    }
  }

  // Pattern 4: Simple year/make/model extraction from title/heading patterns
  if (vehicles.length === 0) {
    const titlePattern = /(20\d{2})\s+(Buick|GMC|Chevrolet|Ford|Toyota|Honda|Nissan|Ram|Jeep|Dodge|Chrysler|Hyundai|Kia|Subaru|Mazda|Volkswagen|BMW|Mercedes|Audi|Lexus|Infiniti|Acura|Cadillac|Lincoln|Genesis|Volvo|Land Rover|Porsche|Tesla)\s+([\w\s]+?)(?:\s*[-|•]|\s*<)/gi;
    let titleMatch;
    while ((titleMatch = titlePattern.exec(html)) !== null) {
      vehicles.push({
        year: parseInt(titleMatch[1], 10),
        make: titleMatch[2].trim(),
        model: titleMatch[3].trim().replace(/\s+$/, ''),
        condition,
      });
    }
  }

  return vehicles;
}

function parseJsonLdVehicle(data: Record<string, unknown>, condition: 'new' | 'used'): ScrapedVehicle | null {
  const name = (data.name as string) || '';
  const yearMatch = name.match(/^(\d{4})/);
  if (!yearMatch) return null;

  const year = parseInt(yearMatch[1], 10);
  const rest = name.slice(5).trim();
  const parts = rest.split(/\s+/);
  if (parts.length < 2) return null;

  const make = parts[0];
  const model = parts.slice(1).join(' ');

  const offers = data.offers as Record<string, unknown> | undefined;
  const price = offers?.price ? Number(offers.price) : undefined;
  const vin = (data.vehicleIdentificationNumber as string) || (data.vin as string) || undefined;
  const mileage = data.mileageFromOdometer
    ? typeof data.mileageFromOdometer === 'object'
      ? Number((data.mileageFromOdometer as Record<string, unknown>).value)
      : Number(data.mileageFromOdometer)
    : undefined;
  const color = (data.color as string) || undefined;
  const image = (data.image as string) || undefined;
  const url = (data.url as string) || undefined;

  return {
    vin,
    year,
    make,
    model,
    price: price && !isNaN(price) ? price : undefined,
    mileage: mileage && !isNaN(mileage) ? mileage : undefined,
    color,
    image_url: image,
    detail_url: url,
    condition,
  };
}

/**
 * Attempt to fetch and parse inventory from a dealership URL
 */
async function scrapeEndpoint(url: string, condition: 'new' | 'used'): Promise<ScrapedVehicle[]> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    const response = await fetch(url, {
      headers: HEADERS,
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!response.ok) return [];

    const contentType = response.headers.get('content-type') || '';

    // If it returns JSON directly
    if (contentType.includes('application/json')) {
      const json = await response.json();
      const vehicles: ScrapedVehicle[] = [];

      // Handle common JSON response formats
      const items = json.inventory || json.vehicles || json.results || json.data || json;
      if (Array.isArray(items)) {
        for (const item of items) {
          if (item.year && item.make && item.model) {
            vehicles.push({
              vin: item.vin || item.VIN,
              stock_number: item.stockNumber || item.stock_number || item.stockNum,
              year: Number(item.year),
              make: String(item.make),
              model: String(item.model),
              trim: item.trim || item.trimName,
              price: item.price || item.internetPrice || item.msrp ? Number(item.price || item.internetPrice || item.msrp) : undefined,
              mileage: item.mileage || item.odometer ? Number(item.mileage || item.odometer) : undefined,
              color: item.exteriorColor || item.color,
              body: item.bodyStyle || item.body || item.bodyType,
              image_url: item.imageUrl || item.photo || item.image,
              detail_url: item.url || item.detailUrl || item.vdpUrl,
              condition,
            });
          }
        }
      }
      return vehicles;
    }

    // Otherwise parse HTML
    const html = await response.text();
    return parseVehiclesFromHTML(html, condition);
  } catch {
    return [];
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { type = 'all' } = body; // 'new', 'used', or 'all'

    const results: ScrapedVehicle[] = [];
    const errors: string[] = [];

    const typesToScrape: ('new' | 'used')[] = type === 'all' ? ['new', 'used'] : [type as 'new' | 'used'];

    for (const vehicleType of typesToScrape) {
      const endpoints = ENDPOINTS[vehicleType];
      let found = false;

      for (const endpoint of endpoints) {
        const url = `${DEALER_URL}${endpoint}`;
        const vehicles = await scrapeEndpoint(url, vehicleType);

        if (vehicles.length > 0) {
          results.push(...vehicles);
          found = true;
          break; // Use the first endpoint that works
        }
      }

      if (!found) {
        errors.push(`Could not scrape ${vehicleType} inventory from website`);
      }
    }

    // Deduplicate by VIN if available
    const seen = new Set<string>();
    const deduped = results.filter(v => {
      if (v.vin) {
        if (seen.has(v.vin)) return false;
        seen.add(v.vin);
      }
      return true;
    });

    // Compare with database inventory
    const { data: dbVehicles } = await supabaseAdmin
      .from('vehicles')
      .select('vin, stock_number, year, make, model, price, mileage');

    const dbVinSet = new Set((dbVehicles || []).map((v: Record<string, unknown>) => v.vin as string));
    const scrapedVinSet = new Set(deduped.filter(v => v.vin).map(v => v.vin!));

    // Vehicles on website but not in our DB
    const missingFromDb = deduped.filter(v => v.vin && !dbVinSet.has(v.vin));

    // Vehicles in our DB but not on website (potentially sold)
    const potentiallySold = (dbVehicles || []).filter(
      (v: Record<string, unknown>) => v.vin && !scrapedVinSet.has(v.vin as string)
    );

    return NextResponse.json({
      scraped: deduped,
      total_scraped: deduped.length,
      new_count: deduped.filter(v => v.condition === 'new').length,
      used_count: deduped.filter(v => v.condition === 'used').length,
      missing_from_db: missingFromDb,
      potentially_sold: potentiallySold,
      db_total: dbVehicles?.length || 0,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error('Scrape error:', error);
    return NextResponse.json({ error: 'Scraping failed' }, { status: 500 });
  }
}
