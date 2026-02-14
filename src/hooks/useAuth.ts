"use client";
import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import type { Profile } from "@/lib/supabase/types";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  const fetchProfile = useCallback(async (userId: string, userObj?: User) => {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();

    if (data) {
      setProfile(data);
    } else if (userObj) {
      // Fallback: build a partial profile from auth user metadata
      // This handles cases where the profile row hasn't been created yet
      const meta = userObj.user_metadata;
      setProfile({
        id: userId,
        full_name: meta?.full_name || userObj.email || "User",
        role: "salesperson",
        dealership_name: null,
        created_at: userObj.created_at || "",
        updated_at: userObj.created_at || "",
      });
    }
  }, [supabase]);

  useEffect(() => {
    const getUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUser(user);
      if (user) {
        await fetchProfile(user.id, user);
      }
      setLoading(false);
    };
    getUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) {
        await fetchProfile(currentUser.id, currentUser);
      } else {
        setProfile(null);
      }
    });

    return () => subscription.unsubscribe();
  }, [fetchProfile]);

  const signOut = async () => {
    // Clear local state immediately
    setUser(null);
    setProfile(null);
    try {
      // Call server-side signout to clear HTTP-only cookies
      await fetch("/api/auth/signout", { method: "POST" });
      // Also clear client-side session
      await supabase.auth.signOut();
    } catch (e) {
      console.error("Sign out error:", e);
    }
    // Force full page reload to clear all cached state
    window.location.replace("/auth/login");
  };

  return { user, profile, loading, signOut, supabase };
}
