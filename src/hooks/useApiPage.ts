import { useCallback, useEffect, useRef, useState } from 'react';

import { errorMessage } from '../api/client';

export interface PageState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

/**
 * Загрузка данных с защитой от гонок: при быстрой смене зависимостей
 * (страница, фильтр) результат устаревшего запроса игнорируется по
 * порядковому номеру, поэтому старый ответ не может перезаписать новый.
 */
export function useApiPage<T>(loader: () => Promise<T | null>, deps: readonly unknown[]): PageState<T> & { reload: () => void } {
  const [state, setState] = useState<PageState<T>>({ data: null, loading: true, error: null });
  const sequence = useRef(0);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  const reload = useCallback(() => {
    const current = ++sequence.current;
    setState((previous) => ({ ...previous, loading: true, error: null }));
    loaderRef
      .current()
      .then((data) => {
        if (current === sequence.current) {
          setState({ data: data as T, loading: false, error: null });
        }
      })
      .catch((cause: unknown) => {
        if (current === sequence.current) {
          setState({ data: null, loading: false, error: errorMessage(cause) });
        }
      });
  }, []);

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { ...state, reload };
}
