import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { TRANSLATIONS, type Translations } from '../shared/i18n';
import type { ConsentRecord, LanguageCode, PublicUser, StudentProfile } from '../shared/types';
import { apiRequest, setAuthToken } from '../lib/api';

type TextScale = 'normal' | 'large' | 'xlarge';

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'warning' | 'error' | 'info';
}

interface AppContextValue {
  user: PublicUser | null;
  profile: StudentProfile | null;
  consent: ConsentRecord | null;
  unreadNotifications: number;
  authLoading: boolean;
  refreshSession: () => Promise<void>;
  loginSuccess: (user: PublicUser, token?: string) => Promise<void>;
  logout: () => Promise<void>;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: Translations;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  textScale: TextScale;
  setTextScale: (scale: TextScale) => void;
  reducedMotion: boolean;
  setReducedMotion: (v: boolean) => void;
  lowDataMode: boolean;
  setLowDataMode: (v: boolean) => void;
  isOnline: boolean;
  toasts: ToastItem[];
  notify: (title: string, tone?: ToastItem['tone'], description?: string) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [consent, setConsent] = useState<ConsentRecord | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [authLoading, setAuthLoading] = useState(true);

  const [language, setLanguageState] = useState<LanguageCode>(() => {
    const saved = localStorage.getItem('vs_lang');
    return saved === 'hi' || saved === 'mr' ? saved : 'en';
  });

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('vs_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [textScale, setTextScaleState] = useState<TextScale>(() => {
    const saved = localStorage.getItem('vs_text_scale');
    return saved === 'large' || saved === 'xlarge' ? saved : 'normal';
  });

  const [reducedMotion, setReducedMotionState] = useState<boolean>(() => {
    return localStorage.getItem('vs_reduced_motion') === 'true';
  });

  const [lowDataMode, setLowDataModeState] = useState<boolean>(() => {
    return localStorage.getItem('vs_low_data') === 'true';
  });

  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('vs_theme', theme);
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('text-scale-large', 'text-scale-xlarge');
    if (textScale === 'large') root.classList.add('text-scale-large');
    if (textScale === 'xlarge') root.classList.add('text-scale-xlarge');
    localStorage.setItem('vs_text_scale', textScale);
  }, [textScale]);

  useEffect(() => {
    document.documentElement.classList.toggle('reduced-motion', reducedMotion);
    localStorage.setItem('vs_reduced_motion', String(reducedMotion));
  }, [reducedMotion]);

  useEffect(() => {
    localStorage.setItem('vs_low_data', String(lowDataMode));
  }, [lowDataMode]);

  useEffect(() => {
    document.documentElement.lang = language;
    localStorage.setItem('vs_lang', language);
  }, [language]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (title: string, tone: ToastItem['tone'] = 'info', description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, tone, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4800);
    },
    []
  );

  const refreshSession = useCallback(async () => {
    try {
      const data = await apiRequest<{
        user: PublicUser;
        profile: StudentProfile | null;
        consent: ConsentRecord | null;
        unreadNotifications: number;
      }>('/auth/me');
      setUser(data.user);
      setProfile(data.profile);
      setConsent(data.consent);
      setUnreadNotifications(data.unreadNotifications);
    } catch {
      setUser(null);
      setProfile(null);
      setConsent(null);
      setUnreadNotifications(0);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const loginSuccess = useCallback(
    async (loggedInUser: PublicUser, token?: string) => {
      if (token) setAuthToken(token);
      setUser(loggedInUser);
      await refreshSession();
    },
    [refreshSession]
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setAuthToken(null);
    setUser(null);
    setProfile(null);
    setConsent(null);
    setUnreadNotifications(0);
    notify('Signed out safely', 'info');
  }, [notify]);

  return (
    <AppContext.Provider
      value={{
        user,
        profile,
        consent,
        unreadNotifications,
        authLoading,
        refreshSession,
        loginSuccess,
        logout,
        language,
        setLanguage: setLanguageState,
        t: TRANSLATIONS[language],
        theme,
        toggleTheme: () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light')),
        textScale,
        setTextScale: setTextScaleState,
        reducedMotion,
        setReducedMotion: setReducedMotionState,
        lowDataMode,
        setLowDataMode: setLowDataModeState,
        isOnline,
        toasts,
        notify,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
