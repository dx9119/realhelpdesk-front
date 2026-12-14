import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useResource } from './useResource';

describe('useResource', () => {
  it('loads data with etag', async () => {
    const { result } = renderHook(() =>
      useResource(() => Promise.resolve({ data: { id: 7 }, etag: 'W/"7"' }), []),
    );
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toEqual({ id: 7 });
    expect(result.current.etag).toBe('W/"7"');
  });

  it('updateEtag replaces the etag without reloading', async () => {
    const loader = vi.fn(() => Promise.resolve({ data: 'x', etag: null }));
    const { result } = renderHook(() => useResource(loader, []));
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.updateEtag('W/"2"'));
    expect(result.current.etag).toBe('W/"2"');
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('surfaces error text', async () => {
    const { result } = renderHook(() =>
      useResource(() => Promise.reject(new Error('boom')), []),
    );
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe('boom');
    expect(result.current.data).toBeNull();
  });
});
