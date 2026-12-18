import { createContext, useContext } from 'react';

export type ToastVariant = 'info' | 'ok' | 'error';

export interface ToastApi {
  notify: (message: string, variant?: ToastVariant) => void;
}

export const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
}
