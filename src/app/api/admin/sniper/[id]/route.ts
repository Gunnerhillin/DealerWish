import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function POST(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const wishId = params.id;

    // Fetch the wish to get original user and details
    const { data: wish, error: wishError } = await supabaseAdmin
      .from('wishes')
      .select('id, user_id, customer_name, make, model, status, sniped_by')
      .eq('id', wishId)
      .single();

    if (wishError || !wish) {
      return NextResponse.json({ error: 'Wish not found' }, { status: 404 });
    }

    if (wish.sniped_by) {
      return NextResponse.json({ error: 'Lead has already been sniped' }, { status: 400 });
    }

    if (wish.status !== 'active') {
      return NextResponse.json({ error: 'Lead is no longer active' }, { status: 400 });
    }

    const originalUserId = wish.user_id;
    const now = new Date().toISOString();

    // Update wish: transfer ownership and mark as sniped
    const { data: updatedWish, error: updateError } = await supabaseAdmin
      .from('wishes')
      .update({
        sniped_by: user.id,
        sniped_at: now,
        original_user_id: originalUserId,
        user_id: user.id,
      })
      .eq('id', wishId)
      .select()
      .single();

    if (updateError) {
      console.error('Error updating wish:', updateError);
      return NextResponse.json({ error: 'Failed to take lead' }, { status: 500 });
    }

    // Get original salesperson name for notification
    const { data: originalProfile } = await supabaseAdmin
      .from('profiles')
      .select('full_name')
      .eq('id', originalUserId)
      .single();

    const vehicleDesc = [wish.make, wish.model].filter(Boolean).join(' ') || 'a vehicle';

    // Create notification for original salesperson
    await supabaseAdmin
      .from('notifications')
      .insert({
        user_id: originalUserId,
        wish_id: wishId,
        type: 'lead_sniped',
        title: 'Lead Reassigned',
        body: `Your lead for ${wish.customer_name} wanting ${vehicleDesc} has been reassigned after 30+ days of inactivity.`,
      });

    // Create notification for admin
    await supabaseAdmin
      .from('notifications')
      .insert({
        user_id: user.id,
        wish_id: wishId,
        type: 'lead_sniped',
        title: 'Lead Acquired',
        body: `You acquired the lead for ${wish.customer_name} wanting ${vehicleDesc} from ${originalProfile?.full_name || 'a salesperson'}.`,
      });

    return NextResponse.json({
      success: true,
      message: 'Lead successfully taken',
      wish: updatedWish,
    });
  } catch (error) {
    console.error('Sniper POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
