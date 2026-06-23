import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { supabase } from "../supabaseClient";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [campaign, setCampaign] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (uid) => {
    if (!uid) {
      setProfile(null);
      setCampaign(null);
      return null;
    }
    const { data: prof } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", uid)
      .single();
    setProfile(prof || null);
    if (prof?.campaign_id) {
      const { data: camp } = await supabase
        .from("campaigns")
        .select("*")
        .eq("id", prof.campaign_id)
        .single();
      setCampaign(camp || null);
    } else {
      setCampaign(null);
    }
    return prof || null;
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data } = await supabase.auth.getSession();
      const sessUser = data?.session?.user ?? null;
      if (!active) return;
      setUser(sessUser);
      await loadProfile(sessUser?.id);
      setLoading(false);
    })();

    const { data: sub } = supabase.auth.onAuthStateChange(async (_e, session) => {
      const sessUser = session?.user ?? null;
      setUser(sessUser);
      await loadProfile(sessUser?.id);
    });
    return () => {
      active = false;
      sub?.subscription?.unsubscribe();
    };
  }, [loadProfile]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setCampaign(null);
  }, []);

  const refresh = useCallback(() => loadProfile(user?.id), [user, loadProfile]);

  const value = {
    user,
    profile,
    campaign,
    role: profile?.role,
    loading,
    signOut,
    refresh,
    displayName: profile
      ? `${profile.first_name || ""} ${profile.last_name || ""}`.trim() || profile.email
      : "",
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
