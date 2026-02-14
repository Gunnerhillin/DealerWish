import { NextRequest, NextResponse } from "next/server";
import { markAllAsRead, getUnreadCount } from "@/lib/notifications/in-app";
import { createClient } from "@/lib/supabase/server";

export async function POST(_request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const countBefore = await getUnreadCount(user.id);
    await markAllAsRead(user.id);

    return NextResponse.json({
      success: true,
      count: countBefore,
    });
  } catch (error) {
    console.error("Error marking all notifications as read:", error);
    return NextResponse.json(
      { error: "Failed to mark all notifications as read" },
      { status: 500 }
    );
  }
}
