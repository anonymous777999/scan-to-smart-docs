import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

/**
 * Syncs next-themes with the user's profile.theme_preference.
 * - On login: loads saved preference and applies it.
 * - On theme change: persists to profile.
 */
export const useThemeSync = () => {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const loadedForUserRef = useRef<string | null>(null);
  const loadedThemeRef = useRef<string | null>(null);

  // Load saved theme when user logs in
  useEffect(() => {
    if (!user) {
      loadedForUserRef.current = null;
      loadedThemeRef.current = null;
      return;
    }
    if (loadedForUserRef.current === user.id) return;

    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("profiles")
        .select("theme_preference")
        .eq("user_id", user.id)
        .maybeSingle();
      if (cancelled) return;
      const saved = data?.theme_preference ?? "system";
      loadedForUserRef.current = user.id;
      loadedThemeRef.current = saved;
      if (saved !== theme) setTheme(saved);
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Persist theme changes
  useEffect(() => {
    if (!user || !theme) return;
    if (loadedForUserRef.current !== user.id) return; // wait until initial load done
    if (loadedThemeRef.current === theme) return; // no change vs saved
    loadedThemeRef.current = theme;
    supabase
      .from("profiles")
      .update({ theme_preference: theme })
      .eq("user_id", user.id)
      .then(() => {});
  }, [theme, user?.id]);
};
