import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { setTokenProvider, setUnauthorizedHandler } from '../api/client';
import { AuthContext, type AuthContextValue, type AuthProfile, type AuthStatus } from './AuthContext';
import { keycloak } from './keycloak';

function readProfile(): AuthProfile {
  const parsed = (keycloak.tokenParsed ?? {}) as Record<string, unknown>;
  const realmAccess = parsed.realm_access as { roles?: string[] } | undefined;
  const composedName = [parsed.given_name, parsed.family_name].filter(Boolean).join(' ');

  return {
    username: parsed.preferred_username as string | undefined,
    email: parsed.email as string | undefined,
    fullName: (parsed.name as string | undefined) || composedName || (parsed.preferred_username as string | undefined),
    roles: realmAccess?.roles ?? [],
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [profile, setProfile] = useState<AuthProfile>({ roles: [] });
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) {
      return;
    }
    initialized.current = true;

    setTokenProvider(async () => {
      try {
        await keycloak.updateToken(30);
      } catch {
        await keycloak.login();
        return undefined;
      }
      return keycloak.token;
    });

    // 401 значит, что сессия недействительна (токен отозван или истёк).
    // Не продолжаем слать запросы: сбрасываем токен и показываем экран входа.
    setUnauthorizedHandler(() => {
      keycloak.clearToken();
      setProfile({ roles: [] });
      setStatus('anonymous');
    });

    keycloak
      .init({ onLoad: 'check-sso', pkceMethod: 'S256', checkLoginIframe: false })
      .then((authenticated) => {
        if (authenticated) {
          setProfile(readProfile());
          setStatus('authenticated');
        } else {
          setStatus('anonymous');
        }
      })
      .catch((error: unknown) => {
        // Не печатаем объект ошибки: в нём могут оказаться URL с параметрами
        // OIDC-редиректа. Детали остаются в отладчике Keycloak.
        console.error('Не удалось инициализировать Keycloak', error instanceof Error ? error.name : 'unknown');
        setStatus('anonymous');
      });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      ...profile,
      login: () => {
        void keycloak.login({ redirectUri: window.location.origin + '/' });
      },
      logout: () => {
        void keycloak.logout({ redirectUri: window.location.origin + '/' });
      },
    }),
    [status, profile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
