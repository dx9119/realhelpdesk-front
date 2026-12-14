import { useCallback, useState } from 'react';

import { errorMessage } from '../api/client';

export interface FormSubmitState {
  submitting: boolean;
  error: string | null;
  submit: (action: () => Promise<unknown>) => Promise<boolean>;
  clearError: () => void;
}

/**
 * Единый паттерн «submit → ошибка/успех» для форм создания и редактирования.
 * submit() возвращает true при успехе, чтобы вызывающий код мог продолжить
 * (сброс формы, навигация).
 */
export function useFormSubmit(): FormSubmitState {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(async (action: () => Promise<unknown>): Promise<boolean> => {
    setSubmitting(true);
    setError(null);
    try {
      await action();
      return true;
    } catch (cause) {
      setError(errorMessage(cause));
      return false;
    } finally {
      setSubmitting(false);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return { submitting, error, submit, clearError };
}
