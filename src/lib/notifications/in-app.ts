import { supabaseAdmin } from "@/lib/supabase/admin";

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  wish_id?: string;
  match_id?: string;
  read_at?: string | null;
  created_at: string;
}

export async function createNotification(
  userId: string,
  type: string,
  title: string,
  body: string,
  wishId?: string,
  matchId?: string
): Promise<string | null> {
  try {
    const { data, error } = await supabaseAdmin
      .from("notifications")
      .insert({
        user_id: userId,
        type,
        title,
        body,
        wish_id: wishId || null,
        match_id: matchId || null,
      })
      .select("id")
      .single();

    if (error) {
      console.error("Error creating notification:", error);
      return null;
    }

    return data?.id || null;
  } catch (error) {
    console.error("Unexpected error creating notification:", error);
    return null;
  }
}

export async function getUnreadCount(userId: string): Promise<number> {
  try {
    const { count, error } = await supabaseAdmin
      .from("notifications")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("read_at", null);

    if (error) {
      console.error("Error getting unread count:", error);
      return 0;
    }

    return count || 0;
  } catch (error) {
    console.error("Unexpected error getting unread count:", error);
    return 0;
  }
}

export async function markAsRead(notificationId: string): Promise<void> {
  try {
    const { error } = await supabaseAdmin
      .from("notifications")
      .update({
        read_at: new Date().toISOString(),
      })
      .eq("id", notificationId);

    if (error) {
      console.error("Error marking notification as read:", error);
    }
  } catch (error) {
    console.error("Unexpected error marking notification as read:", error);
  }
}

export async function markAllAsRead(userId: string): Promise<void> {
  try {
    const { error } = await supabaseAdmin
      .from("notifications")
      .update({
        read_at: new Date().toISOString(),
      })
      .eq("user_id", userId)
      .is("read_at", null);

    if (error) {
      console.error("Error marking all notifications as read:", error);
    }
  } catch (error) {
    console.error("Unexpected error marking all as read:", error);
  }
}

export async function getNotifications(
  userId: string,
  limit: number = 50,
  includeRead: boolean = true
): Promise<Notification[]> {
  try {
    let query = supabaseAdmin
      .from("notifications")
      .select(
        "id, user_id, type, title, body, wish_id, match_id, read_at, created_at"
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (!includeRead) {
      query = query.is("read_at", null);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Error fetching notifications:", error);
      return [];
    }

    return (data || []) as Notification[];
  } catch (error) {
    console.error("Unexpected error fetching notifications:", error);
    return [];
  }
}

export async function deleteNotification(notificationId: string): Promise<void> {
  try {
    const { error } = await supabaseAdmin
      .from("notifications")
      .delete()
      .eq("id", notificationId);

    if (error) {
      console.error("Error deleting notification:", error);
    }
  } catch (error) {
    console.error("Unexpected error deleting notification:", error);
  }
}

export async function deleteOldNotifications(
  userId: string,
  daysOld: number = 30
): Promise<void> {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const { error } = await supabaseAdmin
      .from("notifications")
      .delete()
      .eq("user_id", userId)
      .lt("created_at", cutoffDate.toISOString());

    if (error) {
      console.error("Error deleting old notifications:", error);
    }
  } catch (error) {
    console.error("Unexpected error deleting old notifications:", error);
  }
}
