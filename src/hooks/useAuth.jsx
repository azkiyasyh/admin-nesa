import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured, getSupabaseClient } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(!isSupabaseConfigured);

  useEffect(() => {
    let subscription = null;
    let isMounted = true;

    async function initAuth() {
      const client = await getSupabaseClient();
      if (!isMounted) return;

      if (!isSupabaseConfigured || !client) {
        // In demo mode or Supabase not yet linked, check local demo session
        const storedDemo = localStorage.getItem('nesamate_demo_admin');
        if (storedDemo === 'true') {
          setUser({ email: 'panitia@nesamate.unesa.ac.id', role: 'admin' });
          setIsAdmin(true);
        }
        setIsDemoMode(true);
        setIsLoading(false);
        return;
      }

      setIsDemoMode(false);

      // Supabase Auth session listener
      const { data: { session: initialSession } } = await client.auth.getSession();
      if (!isMounted) return;
      handleSession(initialSession);
      setIsLoading(false);

      const { data } = client.auth.onAuthStateChange((_event, nextSession) => {
        handleSession(nextSession);
        setIsLoading(false);
      });
      subscription = data?.subscription;
    }

    initAuth();

    return () => {
      isMounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  function handleSession(currentSession) {
    setSession(currentSession);
    if (currentSession?.user) {
      // Verify app_metadata.role === 'admin'
      const role = currentSession.user.app_metadata?.role;
      if (role === 'admin') {
        setUser(currentSession.user);
        setIsAdmin(true);
        setIsDemoMode(false);
      } else {
        // Not admin: sign out and raise error
        supabase.auth.signOut();
        setUser(null);
        setIsAdmin(false);
      }
    } else {
      setUser(null);
      setIsAdmin(false);
    }
  }

  async function login(email, password) {
    if (!isSupabaseConfigured) {
      // Demo login
      if (email && password) {
        localStorage.setItem('nesamate_demo_admin', 'true');
        setUser({ email, role: 'admin' });
        setIsAdmin(true);
        setIsDemoMode(true);
        return { success: true };
      }
      throw new Error('Masukkan email dan kata sandi valid');
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      throw error;
    }

    const role = data.user?.app_metadata?.role;
    if (role !== 'admin') {
      await supabase.auth.signOut();
      throw new Error('Akun tidak punya akses. Hanya panitia dengan peran Admin yang diizinkan.');
    }

    setUser(data.user);
    setIsAdmin(true);
    setIsDemoMode(false);
    return { success: true };
  }

  function loginDemo() {
    localStorage.setItem('nesamate_demo_admin', 'true');
    setUser({ email: 'admin-demo@nesamate.unesa.ac.id', role: 'admin' });
    setIsAdmin(true);
    setIsDemoMode(true);
  }

  async function logout() {
    localStorage.removeItem('nesamate_demo_admin');
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setIsAdmin(false);
    setIsDemoMode(!isSupabaseConfigured);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isAdmin,
        isLoading,
        isDemoMode,
        setIsDemoMode,
        login,
        loginDemo,
        logout,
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
