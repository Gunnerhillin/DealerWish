import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createClient();
    const { id } = params;
    const body = await request.json();
    const { action } = body;

    if (!action || (action !== 'dismiss' && action !== 'fulfill')) {
      return NextResponse.json(
        { error: 'Invalid action. Must be "dismiss" or "fulfill"' },
        { status: 400 }
      );
    }

    if (action === 'dismiss') {
      // Mark the match as dismissed (update status or soft delete)
      const { data, error } = await supabase
        .from('wish_matches')
        .update({ dismissed_at: new Date().toISOString() })
        .eq('id', id)
        .select(`
          id,
          wish_id,
          vehicle_id,
          score,
          match_type,
          created_at,
          wishes (
            id,
            customer_name,
            criteria_summary,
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
            body_type,
            transmission,
            fuel_type
          )
        `)
        .single();

      if (error) {
        console.error('Database error:', error);
        return NextResponse.json(
          { error: 'Failed to dismiss match' },
          { status: 500 }
        );
      }

      return NextResponse.json({
        id: data.id,
        wish_id: data.wish_id,
        vehicle_id: data.vehicle_id,
        score: data.score,
        match_type: data.match_type,
        created_at: data.created_at,
        wish: data.wishes,
        vehicle: data.vehicles,
        message: 'Match dismissed successfully',
      });
    }

    if (action === 'fulfill') {
      // Get the match to retrieve wish_id
      const { data: matchData, error: matchError } = await supabase
        .from('wish_matches')
        .select('wish_id, vehicle_id')
        .eq('id', id)
        .single();

      if (matchError || !matchData) {
        return NextResponse.json(
          { error: 'Match not found' },
          { status: 404 }
        );
      }

      const wish_id = matchData.wish_id;
      const vehicle_id = matchData.vehicle_id;

      // Update the wish status to 'fulfilled'
      const { error: updateError } = await supabase
        .from('wishes')
        .update({
          status: 'fulfilled',
          fulfilled_vehicle_id: vehicle_id,
          fulfilled_at: new Date().toISOString(),
        })
        .eq('id', wish_id);

      if (updateError) {
        console.error('Database error:', updateError);
        return NextResponse.json(
          { error: 'Failed to fulfill wish' },
          { status: 500 }
        );
      }

      // Return the updated match
      const { data, error } = await supabase
        .from('wish_matches')
        .select(`
          id,
          wish_id,
          vehicle_id,
          score,
          match_type,
          created_at,
          wishes (
            id,
            customer_name,
            criteria_summary,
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
            body_type,
            transmission,
            fuel_type
          )
        `)
        .eq('id', id)
        .single();

      if (error) {
        console.error('Database error:', error);
        return NextResponse.json(
          { error: 'Failed to fetch updated match' },
          { status: 500 }
        );
      }

      return NextResponse.json({
        id: data.id,
        wish_id: data.wish_id,
        vehicle_id: data.vehicle_id,
        score: data.score,
        match_type: data.match_type,
        created_at: data.created_at,
        wish: data.wishes,
        vehicle: data.vehicles,
        message: 'Wish fulfilled successfully',
      });
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Error in match PATCH:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
