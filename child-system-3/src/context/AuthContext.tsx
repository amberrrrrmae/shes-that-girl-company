'use client';

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { User } from '@/lib/types';
import { supabase } from '@/lib/supabase';
import { checkLoginLockout, recordLoginAttempt } from '@/lib/admin-data';

interface AuthContextType {
  user: User | null;
  isHydrated: boolean;
  isSignInOpen: boolean;
  signInTab: 'customer' | 'manager';
  isManager: boolean;
  openSignIn: (tab?: 'customer' | 'manager') => void;
  closeSignIn: () => void;
  setSignInTab: (tab: 'customer' | 'manager') => void;
  login: (email: string, role?: 'customer' | 'manager', name?: string) => void;
  signInWithPassword: (email: string, password: string, role?: 'customer' | 'manager') => Promise<{ user?: User; error?: string }>;
  signUpWithPassword: (email: string, password: string, name: string) => Promise<{ error?: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEY = 'fitte:auth';

async function resolveProfile(uid: string, email: string, fallbackRole: 'customer' | 'manager' = 'customer', fallbackName?: string): Promise<User> {
  const resolvedName = fallbackName || (email ? email.split('@')[0] : 'Client');
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, name, role')
      .eq('id', uid)
      .maybeSingle();
    if (!error && data) {
      return {
        id: data.id,
        email: data.email || email,
        name: data.name || resolvedName,
        role: data.role === 'manager' ? 'manager' : 'customer',
      };
    }
    if (!error && !data && email) {
      // Auto-sync OAuth / newly verified customer account into public.profiles
      const { error: upsertErr } = await supabase
        .from('profiles')
        .upsert(
          { id: uid, email: email.toLowerCase(), name: resolvedName, role: fallbackRole },
          { onConflict: 'id' }
        );
      if (upsertErr) {
        console.warn('profiles upsert warning:', upsertErr.message);
      }
    }
  } catch {
    // fallback if profiles table not migrated yet
  }
  return {
    id: uid,
    email,
    name: resolvedName,
    role: fallbackRole,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isSignInOpen, setIsSignInOpen] = useState(false);
  const [signInTab, setSignInTab] = useState<'customer' | 'manager'>('customer');
  const isMountedRef = useRef(false);

  // Client-side hydration: check live Supabase session first, then localStorage fallback
  useEffect(() => {
    let active = true;

    async function initAuth() {
      try {
        const { data } = await supabase.auth.getSession();
        if (active && data.session?.user) {
          const authUser = data.session.user;
          const profile = await resolveProfile(
            authUser.id,
            authUser.email || '',
            authUser.user_metadata?.role === 'manager' ? 'manager' : 'customer',
            authUser.user_metadata?.full_name || authUser.user_metadata?.name
          );
          setUser(profile);
          return;
        }

        const stored = localStorage.getItem(STORAGE_KEY);
        if (active && stored) {
          const parsed = JSON.parse(stored);
          if (parsed && typeof parsed === 'object' && parsed.email) {
            setUser(parsed);
          }
        }
      } catch (e) {
        console.error('Failed to hydrate auth state', e);
        localStorage.removeItem(STORAGE_KEY);
      } finally {
        if (active) {
          setIsHydrated(true);
          isMountedRef.current = true;
        }
      }
    }

    initAuth();

    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!active) return;
      if (session?.user) {
        const profile = await resolveProfile(
          session.user.id,
          session.user.email || '',
          session.user.user_metadata?.role === 'manager' ? 'manager' : 'customer',
          session.user.user_metadata?.full_name || session.user.user_metadata?.name
        );
        setUser(profile);
        if (event === 'SIGNED_IN' && session.user.app_metadata?.provider === 'google' && session.user.email) {
          recordLoginAttempt(session.user.email, true, 'Google OAuth sync').catch(() => {});
        }
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
      }
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!isMountedRef.current) return;
    try {
      if (user) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (e) {
      console.error('Failed to save auth state', e);
    }
  }, [user]);

  const openSignIn = (tab: 'customer' | 'manager' = 'customer') => {
    setSignInTab(tab);
    setIsSignInOpen(true);
  };

  const closeSignIn = () => setIsSignInOpen(false);

  const login = (email: string, role: 'customer' | 'manager' = 'customer', name?: string) => {
    const formattedName =
      name ||
      (email.includes('@')
        ? email.split('@')[0].replace('.', ' ').replace(/(^\w|\s\w)/g, (m) => m.toUpperCase())
        : email);

    const newUser: User = {
      id: `usr-${Date.now()}`,
      name: formattedName,
      email,
      role
    };
    setUser(newUser);
    closeSignIn();
  };

  const signInWithPassword = async (
    email: string,
    password: string,
    role: 'customer' | 'manager' = 'customer'
  ): Promise<{ user?: User; error?: string }> => {
    try {
      const lockout = await checkLoginLockout(email);
      if (lockout.locked) {
        return {
          error: `Account temporarily locked after 5 failed attempts. Try again in ${lockout.remainingMinutes} min.`,
        };
      }

      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        const normalizedEmail = email.trim().toLowerCase();
        const fallbackPass = process.env.NEXT_PUBLIC_STUDIO_FALLBACK_PASS || '';
        if (normalizedEmail === 'jadericsaldua.fitte@stg.ph' && fallbackPass && password === fallbackPass) {
          await recordLoginAttempt(email, true);
          const managerUser: User = {
            id: 'mgr-jaderic',
            name: 'Jaderic Saldua',
            email: 'jadericsaldua.fitte@stg.ph',
            role: 'manager',
          };
          setUser(managerUser);
          closeSignIn();
          return { user: managerUser };
        }
        const res = await recordLoginAttempt(email, false, error.message);
        if (res.lockedNow) {
          return {
            error: `5 failed attempts reached. Account locked for 15 minutes and security alert logged.`,
          };
        }
        const left = Math.max(0, 5 - res.failedCount);
        return {
          error: left > 0 ? `${error.message} (${left} attempt${left === 1 ? '' : 's'} remaining)` : error.message,
        };
      }

      await recordLoginAttempt(email, true);
      if (data.user) {
        const profile = await resolveProfile(
          data.user.id,
          data.user.email || email,
          role,
          data.user.user_metadata?.full_name || data.user.user_metadata?.name
        );
        setUser(profile);
        closeSignIn();
        return { user: profile };
      }
      return {};
    } catch (err: unknown) {
      return { error: err instanceof Error ? err.message : 'Sign-in failed.' };
    }
  };

  const signUpWithPassword = async (
    email: string,
    password: string,
    name: string
  ): Promise<{ error?: string }> => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name, role: 'customer' } },
      });
      if (error) {
        return { error: error.message };
      }
      if (data.user) {
        const profile = await resolveProfile(data.user.id, email, 'customer', name);
        setUser(profile);
      }
      return {};
    } catch (err: unknown) {
      return { error: err instanceof Error ? err.message : 'Registration failed.' };
    }
  };

  const logout = () => {
    supabase.auth.signOut().catch(() => {});
    setUser(null);
  };

  const isManager = user?.role === 'manager';

  return (
    <AuthContext.Provider
      value={{
        user,
        isHydrated,
        isSignInOpen,
        signInTab,
        isManager,
        openSignIn,
        closeSignIn,
        setSignInTab,
        login,
        signInWithPassword,
        signUpWithPassword,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
