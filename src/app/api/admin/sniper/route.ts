import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function GET(_request: NextRequest) {
  try {
    // Verify admin role
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (!profile || profile.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    // Calculate 30 days ago
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const thirtyDaysAgoISO = thirtyDaysAgo.toISOString();

    // Query for snipeable wishes — active, older than 30 days, not mine, not already sniped
    const { data: wishes, error: queryError } = await supabaseAdmin
      .from('wishes')
      .select(`
        id,
        user_id,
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
        source,
        status,
        sniped_by,
        sniped_at,
        created_at
      `)
      .eq('status', 'active')
      .is('sniped_by', null)
      .neq('user_id', user.id)
      .lt('created_at', thirtyDaysAgoISO)
      .order('created_at', { ascending: true });

    if (queryError) {
      console.error('Error querying wishes:', queryError);
      return NextResponse.json({ error: 'Failed to fetch wishes' }, { status: 500 });
    }

    // Get salesperson names and match counts for each wish
    const enrichedWishes = await Promise.all(
      (wishes || []).map(async (wish: Record<string, unknown>) => {
        // Get salesperson name
        const { data: salesperson } = await supabaseAdmin
          .from('profiles')
          .select('full_name')
          .eq('id', wish.user_id as string)
          .single();

        // Get match count
        const { count } = await supabaseAdmin
          .from('wish_matches')
          .select('id', { count: 'exact', head: true })
          .eq('wish_id', wish.id as string);

        const createdDate = new Date(wish.created_at as string);
        const now = new Date();
        const daysDiff = Math.floor((now.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24));

        return {
          ...wish,
          original_salesperson: salesperson?.full_name || 'Unknown',
          match_count: count || 0,
          days_stale: daysDiff,
        };
      })
    );

    return NextResponse.json({ wishes: enrichedWishes });
  } catch (error) {
    console.error('Sniper GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
