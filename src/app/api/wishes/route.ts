import { createClient } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

interface CreateWishRequest {
  customer_name: string;
  customer_phone?: string;
  customer_email?: string;
  make?: string;
  model?: string;
  year_min?: number;
  year_max?: number;
  mileage_max?: number;
  budget_max?: number;
  color_preference?: string;
  body_type?: string;
  vehicle_condition?: 'new' | 'used';
  notes?: string;
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get query parameters
    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get('status');
    const search = searchParams.get('search');

    // Build query - use * to avoid referencing columns that may not exist
    let query = supabase
      .from('wishes')
      .select('*')
      .eq('user_id', user.id);

    // Apply status filter
    if (status && status !== 'all') {
      query = query.eq('status', status);
    }

    // Apply search filter
    if (search) {
      query = query.or(
        `customer_name.ilike.%${search}%,make.ilike.%${search}%,model.ilike.%${search}%`
      );
    }

    // Order by created_at descending
    query = query.order('created_at', { ascending: false });

    const { data: wishes, error, count } = await query;

    if (error) {
      console.error('Error fetching wishes:', error);
      return NextResponse.json(
        { error: 'Failed to fetch wishes' },
        { status: 500 }
      );
    }

    // Get match counts for each wish
    const wishesWithMatches = await Promise.all(
      (wishes || []).map(async (wish) => {
        const { count: matchCount } = await supabase
          .from('wish_matches')
          .select('*', { count: 'exact', head: true })
          .eq('wish_id', wish.id);

        return {
          ...wish,
          match_count: matchCount || 0,
        };
      })
    );

    return NextResponse.json({
      wishes: wishesWithMatches,
      total: count || 0,
    });
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body: CreateWishRequest = await request.json();

    // Validate required fields
    if (!body.customer_name) {
      return NextResponse.json(
        { error: 'customer_name is required' },
        { status: 400 }
      );
    }

    // Create wish
    const { data: wish, error: wishError } = await supabase
      .from('wishes')
      .insert({
        user_id: user.id,
        customer_name: body.customer_name,
        customer_phone: body.customer_phone || null,
        customer_email: body.customer_email || null,
        make: body.make || null,
        model: body.model || null,
        year_min: body.year_min || null,
        year_max: body.year_max || null,
        mileage_max: body.mileage_max || null,
        budget_max: body.budget_max || null,
        color_preference: body.color_preference || null,
        body_type: body.body_type || null,
        notes: body.notes || null,
        status: 'active',
        source: 'manual',
      })
      .select()
      .single();

    if (wishError || !wish) {
      console.error('Error creating wish:', wishError);
      return NextResponse.json(
        { error: 'Failed to create wish' },
        { status: 500 }
      );
    }

    // Run matching engine - get all active vehicles and find matches
    const { data: vehicles, error: vehicleError } = await supabaseAdmin
      .from('vehicles')
      .select('id, year, make, model, price, mileage, color, body')
      .eq('disposition', 'active');

    if (!vehicleError && vehicles && vehicles.length > 0) {
      // Create matches for applicable vehicles
      const matches = vehicles
        .map((vehicle) => {
          let score = 0;

          // Year match
          if (wish.year_min && vehicle.year < wish.year_min) return null;
          if (wish.year_max && vehicle.year > wish.year_max) return null;
          if (wish.year_min && wish.year_max) {
            const yearRange = wish.year_max - wish.year_min;
            const yearDiff = Math.abs(vehicle.year - ((wish.year_min + wish.year_max) / 2));
            score += Math.max(0, 25 - (yearDiff / yearRange) * 25);
          }

          // Make match
          if (wish.make && vehicle.make.toLowerCase() !== wish.make.toLowerCase()) return null;
          if (wish.make) score += 25;

          // Model match
          if (wish.model && vehicle.model.toLowerCase() !== wish.model.toLowerCase()) return null;
          if (wish.model) score += 20;

          // Mileage match
          if (wish.mileage_max && vehicle.mileage > wish.mileage_max) return null;
          if (wish.mileage_max) {
            score += Math.max(0, 15 - (vehicle.mileage / wish.mileage_max) * 15);
          }

          // Budget match
          if (wish.budget_max && vehicle.price > wish.budget_max) return null;
          if (wish.budget_max) {
            score += Math.max(0, 10 - (vehicle.price / wish.budget_max) * 10);
          }

          // Color match
          if (
            wish.color_preference &&
            vehicle.color &&
            vehicle.color.toLowerCase() !== wish.color_preference.toLowerCase()
          ) {
            score -= 5;
          }
          if (wish.color_preference && vehicle.color) score += 5;

          // Body type match
          if (
            wish.body_type &&
            wish.body_type !== 'Any' &&
            vehicle.body &&
            vehicle.body.toLowerCase() !== wish.body_type.toLowerCase()
          ) {
            return null;
          }
          if (wish.body_type && wish.body_type !== 'Any') score += 10;

          return {
            wish_id: wish.id,
            vehicle_id: vehicle.id,
            match_score: Math.round(Math.max(0, Math.min(100, score))),
            match_type: score >= 80 ? 'exact' : score >= 60 ? 'close' : 'partial',
          };
        })
        .filter(Boolean) as Array<{
        wish_id: string;
        vehicle_id: string;
        match_score: number;
        match_type: string;
      }>;

      if (matches.length > 0) {
        const { error: matchError } = await supabaseAdmin
          .from('wish_matches')
          .insert(matches);

        if (matchError) {
          console.error('Error creating matches:', matchError);
        }
      }
    }

    // Get match count
    const { count: matchCount } = await supabase
      .from('wish_matches')
      .select('*', { count: 'exact', head: true })
      .eq('wish_id', wish.id);

    return NextResponse.json(
      {
        ...wish,
        match_count: matchCount || 0,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
