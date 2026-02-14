import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Get URL search params
    const searchParams = request.nextUrl.searchParams;
    const wishId = searchParams.get('wish_id');
    const matchType = searchParams.get('match_type');
    const sort = searchParams.get('sort') || 'score';
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    // Build query with correct DB column names
    let query = supabase
      .from('wish_matches')
      .select(`
        id,
        wish_id,
        vehicle_id,
        match_score,
        match_type,
        scoring_breakdown,
        dismissed,
        created_at,
        wishes (
          id,
          customer_name,
          make,
          model,
          year_min,
          year_max,
          budget_max,
          status
        ),
        vehicles (
          id,
          year,
          make,
          model,
          trim,
          price,
          mileage,
          color,
          body,
          stock_number
        )
      `, { count: 'exact' })
      .eq('dismissed', false);

    // Apply filters
    if (wishId) {
      query = query.eq('wish_id', wishId);
    }

    if (matchType && matchType !== 'all') {
      query = query.eq('match_type', matchType);
    }

    // Apply sorting
    if (sort === 'date') {
      query = query.order('created_at', { ascending: false });
    } else {
      query = query.order('match_score', { ascending: false });
    }

    // Apply pagination
    query = query.range(offset, offset + limit - 1);

    const { data, error, count } = await query;

    if (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to fetch matches' },
        { status: 500 }
      );
    }

    // Transform response - map match_score to score for frontend compatibility
    const matches = data?.map((match: any) => ({
      id: match.id,
      wish_id: match.wish_id,
      vehicle_id: match.vehicle_id,
      score: match.match_score,
      match_type: match.match_type,
      scoring_breakdown: match.scoring_breakdown,
      created_at: match.created_at,
      wish: match.wishes,
      vehicle: match.vehicles,
    })) || [];

    return NextResponse.json({
      matches,
      total: count || 0,
      limit,
      offset,
    });
  } catch (error) {
    console.error('Error in matches GET:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
