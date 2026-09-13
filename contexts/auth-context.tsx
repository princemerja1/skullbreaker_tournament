"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import type { User, Session } from "@supabase/supabase-js";
import { createBrowserClient } from "@/lib/supabase/client";
import { getUserRoleContext } from "@/app/actions/auth-actions";

export interface OrgRoleItem {
  orgId: string;
  role: string;
  orgSlug: string;
  orgName: string;
  orgLogo?: string | null;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isSuperAdmin: boolean;
  orgRoles: OrgRoleItem[];
  signOut: () => Promise<void>;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  loading: true,
  isSuperAdmin: false,
  orgRoles: [],
  signOut: async () => {},
  refreshAuth: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [orgRoles, setOrgRoles] = useState<OrgRoleItem[]>([]);
  const lastFetchedUserIdRef = useRef<string | null>(null);

  const loadRoleContext = useCallback(async (userId?: string) => {
    if (!userId) {
      setIsSuperAdmin(false);
      setOrgRoles([]);
      lastFetchedUserIdRef.current = null;
      return;
    }

    // Skip redundant network calls if role context was already loaded for this user ID
    if (lastFetchedUserIdRef.current === userId) {
      return;
    }

    try {
      const context = await getUserRoleContext();
      setIsSuperAdmin(context.isSuperAdmin);
      setOrgRoles(context.orgRoles);
      lastFetchedUserIdRef.current = userId;
    } catch (err) {
      console.error("[AuthProvider] Failed to load user role context:", err);
      setIsSuperAdmin(false);
      setOrgRoles([]);
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    const supabase = createBrowserClient();
    try {
      const { data: { session: currentSession } } = await supabase.auth.getSession();
      setSession(currentSession);
      setUser(currentSession?.user || null);
      setLoading(false);

      if (currentSession?.user) {
        loadRoleContext(currentSession.user.id).catch(() => {});
      } else {
        setIsSuperAdmin(false);
        setOrgRoles([]);
        lastFetchedUserIdRef.current = null;
      }
    } catch (err) {
      console.error("[AuthProvider] refreshAuth error:", err);
      setLoading(false);
    }
  }, [loadRoleContext]);

  useEffect(() => {
    const supabase = createBrowserClient();

    // Initial check
    refreshAuth();

    // Listen for realtime auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setUser(newSession?.user || null);
      setLoading(false);

      if (newSession?.user) {
        loadRoleContext(newSession.user.id).catch(() => {});
      } else {
        setIsSuperAdmin(false);
        setOrgRoles([]);
        lastFetchedUserIdRef.current = null;
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [refreshAuth, loadRoleContext]);

  const signOut = async () => {
    const supabase = createBrowserClient();
    setLoading(true);
    lastFetchedUserIdRef.current = null;
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setIsSuperAdmin(false);
    setOrgRoles([]);
    setLoading(false);
    if (typeof window !== "undefined") {
      window.location.href = "/";
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isSuperAdmin,
        orgRoles,
        signOut,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
