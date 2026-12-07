import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { ThemeDefaults } from '@/constants/palette';
import { loadProfile, saveProfile, type StoredProfile } from '@/lib/storage';
import type { Retention, ThemeRoles } from '@/lib/types';

type ProfileContextValue = {
  ready: boolean;
  colors: ThemeRoles;
  customized: boolean;
  retention: Retention;
  setColor: (key: keyof ThemeRoles, value: string) => void;
  resetColors: () => void;
  setRetention: (retention: Retention) => void;
};

const ProfileContext = createContext<ProfileContextValue | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const scheme = useColorScheme();
  const base = scheme === 'dark' ? ThemeDefaults.dark : ThemeDefaults.light;
  const [stored, setStored] = useState<StoredProfile>({ theme: null, retention: { kind: 'age', days: 7 } });
  const [ready, setReady] = useState(false);
  const hydrated = useRef(false);

  useEffect(() => {
    let active = true;
    loadProfile()
      .then((profile) => {
        if (!active) {
          return;
        }
        hydrated.current = true;
        setStored(profile);
        setReady(true);
      })
      .catch(() => {
        if (!active) {
          return;
        }
        hydrated.current = true;
        setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated.current) {
      return;
    }
    saveProfile(stored).catch(() => undefined);
  }, [stored]);

  const colors = stored.theme ?? base;

  const setColor = useCallback(
    (key: keyof ThemeRoles, value: string) => {
      setStored((current) => ({
        ...current,
        theme: { ...(current.theme ?? colors), [key]: value.toUpperCase() },
      }));
    },
    [colors],
  );

  const resetColors = useCallback(() => {
    setStored((current) => ({ ...current, theme: null }));
  }, []);

  const setRetention = useCallback((retention: Retention) => {
    setStored((current) => ({ ...current, retention }));
  }, []);

  const value = useMemo(
    () => ({
      ready,
      colors,
      customized: stored.theme != null,
      retention: stored.retention,
      setColor,
      resetColors,
      setRetention,
    }),
    [ready, colors, stored.theme, stored.retention, setColor, resetColors, setRetention],
  );

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile(): ProfileContextValue {
  const value = useContext(ProfileContext);
  if (!value) {
    throw new Error('useProfile must be used within ProfileProvider');
  }
  return value;
}
