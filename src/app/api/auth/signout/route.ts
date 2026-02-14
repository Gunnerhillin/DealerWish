import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST() {
  const supabase = await createClient();
  await supabase.auth.signOut();

  // Redirect to login page - the server client's signOut() clears the cookies
  return NextResponse.json({ success: true });
}
