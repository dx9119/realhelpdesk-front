import { useCallback, useEffect, useRef, useState } from 'react';

import { errorMessage, type ApiResult } from '../api/client';

export interface ResourceState<T> {
  data: T | null;
  etag: string | null;
  loading: boolean;
  error: string | null;
}

/**
 * Загрузка одного ресурса (с ETag при наличии) с той же защитой от гонок,
 * что и у useApiPage.
 */
export function useResource<T>(
  loader: () => Promise<ApiResult<T>>,
  deps: readonly unknown[],
): ResourceState<T> & { reload: () => void; updateEtag: (etag: string | null) => void } {
  const [state, setState] = useState<ResourceState<T>>({ data: null, etag: null, loading: true, error: null });
  const sequence = useRef(0);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  const reload = useCallback(() => {
    const current = ++sequence.current;
    setState((previous) => ({ ...previous, loading: true, error: null }));
    loaderRef
      .current()
      .then(({ data, etag }) => {
        if (current === sequence.current) {
          setState({ data, etag, loading: false, error: null });
        }
      })
      .catch((cause: unknown) => {
        if (current === sequence.current) {
          setState({ data: null, etag: null, loading: false, error: errorMessage(cause) });
        }
      });
  }, []);

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const updateEtag = useCallback((etag: string | null) => {
    setState((previous) => ({ ...previous, etag }));
  }, []);

  return { ...state, reload, updateEtag };
}
