import { createContext, useContext } from 'react';

import type { UserInfoResponse } from '../api/types';

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

export interface AuthProfile {
  username?: string;
  email?: string;
  fullName?: string;
  roles: string[];
}

export interface AuthContextValue extends AuthProfile {
  status: AuthStatus;
  /** Профиль из API: источник истины для роли, email и userId. */
  profile: UserInfoResponse | null;
  userId: number | null;
  isOperator: boolean;
  refreshProfile: () => Promise<void>;
  login: () => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
