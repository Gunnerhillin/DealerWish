import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [wishesRes, vehiclesRes, matchesRes, notificationsRes] = await Promise.all([
      supabase.from("wishes").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "active"),
      supabase.from("vehicles").select("id", { count: "exact", head: true }),
      supabase.from("wish_matches").select("id, wishes!inner(user_id)", { count: "exact", head: true }).eq("wishes.user_id", user.id).eq("dismissed", false),
      supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("read_at", null),
    ]);

    return NextResponse.json({
      activeWishes: wishesRes.count || 0,
      totalVehicles: vehiclesRes.count || 0,
      matchesFound: matchesRes.count || 0,
      unreadNotifications: notificationsRes.count || 0,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
