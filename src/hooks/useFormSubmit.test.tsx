import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '../api/client';
import { useFormSubmit } from './useFormSubmit';

describe('useFormSubmit', () => {
  it('returns true on success and clears submitting', async () => {
    const { result } = renderHook(() => useFormSubmit());
    let ok = false;
    await act(async () => {
      ok = await result.current.submit(() => Promise.resolve());
    });
    expect(ok).toBe(true);
    expect(result.current.submitting).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('captures the error message and returns false on failure', async () => {
    const { result } = renderHook(() => useFormSubmit());
    let ok = true;
    await act(async () => {
      ok = await result.current.submit(() => Promise.reject(new ApiError(422, { title: 'Ошибка', detail: 'Плохие данные' })));
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBe('Плохие данные');
  });

  it('clearError resets the error', async () => {
    const { result } = renderHook(() => useFormSubmit());
    await act(async () => {
      await result.current.submit(() => Promise.reject(new Error('nope')));
    });
    expect(result.current.error).toBe('nope');
    act(() => result.current.clearError());
    expect(result.current.error).toBeNull();
  });

  it('exposes submitting while the action runs', async () => {
    const { result } = renderHook(() => useFormSubmit());
    let release: () => void = () => {};
    const action = vi.fn(() => new Promise<void>((resolve) => { release = resolve; }));
    act(() => {
      void result.current.submit(action);
    });
    expect(result.current.submitting).toBe(true);
    await act(async () => release());
    await waitFor(() => expect(result.current.submitting).toBe(false));
  });
});
