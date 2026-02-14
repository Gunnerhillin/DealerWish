import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

interface UpdateWishRequest {
  customer_name?: string;
  customer_phone?: string | null;
  customer_email?: string | null;
  make?: string | null;
  model?: string | null;
  year_min?: number | null;
  year_max?: number | null;
  mileage_max?: number | null;
  budget_max?: number | null;
  color_preference?: string | null;
  body_type?: string | null;
  notes?: string | null;
  status?: string;
}

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    // Fetch wish with all its data
    const { data: wish, error: wishError } = await supabase
      .from('wishes')
      .select(
        `
        id,
        customer_name,
        customer_phone,
        customer_email,
        make,
        model,
        year_min,
        year_max,
        mileage_max,
        budget_max,
        color_preference,
        body_type,
        notes,
        status,
        source,
        created_at,
        updated_at,
        user_id
      `
      )
      .eq('id', params.id)
      .eq('user_id', user.id)
      .single();

    if (wishError || !wish) {
      return NextResponse.json(
        { error: 'Wish not found' },
        { status: 404 }
      );
    }

    // Fetch matches with vehicle data
    const { data: matches, error: matchError } = await supabase
      .from('wish_matches')
      .select(
        `
        id,
        wish_id,
        vehicle_id,
        match_score,
        match_type,
        created_at,
        vehicles (
          id,
          year,
          make,
          model,
          price,
          mileage,
          color,
          body_type,
          trim,
          features,
          images,
          status
        )
      `
      )
      .eq('wish_id', wish.id)
      .order('match_score', { ascending: false });

    if (matchError) {
      console.error('Error fetching matches:', matchError);
    }

    return NextResponse.json({
      wish,
      matches: matches || [],
    });
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    // Verify wish ownership
    const { data: existingWish, error: checkError } = await supabase
      .from('wishes')
      .select('id, user_id')
      .eq('id', params.id)
      .single();

    if (checkError || !existingWish) {
      return NextResponse.json(
        { error: 'Wish not found' },
        { status: 404 }
      );
    }

    if (existingWish.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }

    const body: UpdateWishRequest = await request.json();

    // Update wish
    const { data: updatedWish, error: updateError } = await supabase
      .from('wishes')
      .update({
        ...(body.customer_name !== undefined && { customer_name: body.customer_name }),
        ...(body.customer_phone !== undefined && { customer_phone: body.customer_phone }),
        ...(body.customer_email !== undefined && { customer_email: body.customer_email }),
        ...(body.make !== undefined && { make: body.make }),
        ...(body.model !== undefined && { model: body.model }),
        ...(body.year_min !== undefined && { year_min: body.year_min }),
        ...(body.year_max !== undefined && { year_max: body.year_max }),
        ...(body.mileage_max !== undefined && { mileage_max: body.mileage_max }),
        ...(body.budget_max !== undefined && { budget_max: body.budget_max }),
        ...(body.color_preference !== undefined && { color_preference: body.color_preference }),
        ...(body.body_type !== undefined && { body_type: body.body_type }),
        ...(body.notes !== undefined && { notes: body.notes }),
        ...(body.status !== undefined && { status: body.status }),
        updated_at: new Date().toISOString(),
      })
      .eq('id', params.id)
      .select()
      .single();

    if (updateError || !updatedWish) {
      console.error('Error updating wish:', updateError);
      return NextResponse.json(
        { error: 'Failed to update wish' },
        { status: 500 }
      );
    }

    // Get match count
    const { count: matchCount } = await supabase
      .from('wish_matches')
      .select('*', { count: 'exact', head: true })
      .eq('wish_id', params.id);

    return NextResponse.json({
      ...updatedWish,
      match_count: matchCount || 0,
    });
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    // Verify wish ownership
    const { data: existingWish, error: checkError } = await supabase
      .from('wishes')
      .select('id, user_id')
      .eq('id', params.id)
      .single();

    if (checkError || !existingWish) {
      return NextResponse.json(
        { error: 'Wish not found' },
        { status: 404 }
      );
    }

    if (existingWish.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }

    // Soft-delete by setting status to 'archived'
    const { error: deleteError } = await supabase
      .from('wishes')
      .update({ status: 'archived' })
      .eq('id', params.id);

    if (deleteError) {
      console.error('Error deleting wish:', deleteError);
      return NextResponse.json(
        { error: 'Failed to delete wish' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
