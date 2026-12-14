import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '../api/client';
import { useApiPage } from './useApiPage';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('useApiPage', () => {
  it('loads data and exposes it', async () => {
    const { result } = renderHook(() => useApiPage(() => Promise.resolve({ items: [1, 2] }), []));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toEqual({ items: [1, 2] });
    expect(result.current.error).toBeNull();
  });

  it('surfaces errors from the loader', async () => {
    const { result } = renderHook(() =>
      useApiPage(() => Promise.reject(new ApiError(500)), []),
    );
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeTruthy();
  });

  it('ignores stale responses when deps change mid-flight (race guard)', async () => {
    const first = deferred<{ id: number }>();
    const second = deferred<{ id: number }>();
    const loaders = [first.promise, second.promise];
    const { result, rerender } = renderHook(({ dep }: { dep: number }) =>
      useApiPage(() => loaders[dep], [dep]),
    { initialProps: { dep: 0 } });

    rerender({ dep: 1 });
    await act(async () => second.resolve({ id: 2 }));
    await act(async () => first.resolve({ id: 1 }));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toEqual({ id: 2 });
  });

  it('reload re-runs the loader', async () => {
    const loader = vi.fn(() => Promise.resolve({ n: 1 }));
    const { result } = renderHook(() => useApiPage(loader, []));
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.reload());
    await waitFor(() => expect(loader).toHaveBeenCalledTimes(2));
  });
});
