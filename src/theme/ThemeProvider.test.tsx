import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useTheme } from './ThemeContext';
import { ThemeProvider } from './ThemeProvider';

function mockMatchMedia(matches: boolean) {
  let current = matches;
  const listeners = new Set<() => void>();
  const media = {
    get matches() {
      return current;
    },
    addEventListener: (_event: string, callback: () => void) => listeners.add(callback),
    removeEventListener: (_event: string, callback: () => void) => listeners.delete(callback),
  };
  window.matchMedia = vi.fn().mockImplementation(() => media) as unknown as typeof window.matchMedia;
  return {
    setMatches(next: boolean) {
      current = next;
      listeners.forEach((listener) => listener());
    },
  };
}

function wrapper({ children }: { children: ReactNode }) {
  return <ThemeProvider>{children}</ThemeProvider>;
}

describe('ThemeProvider', () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it('follows the system preference by default', () => {
    mockMatchMedia(true);
    const { result } = renderHook(() => useTheme(), { wrapper });

    expect(result.current.mode).toBe('system');
    expect(result.current.resolved).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('cycles system → light → dark → system and persists the choice', () => {
    mockMatchMedia(true);
    const { result } = renderHook(() => useTheme(), { wrapper });

    act(() => result.current.cycle());
    expect(result.current.mode).toBe('light');
    expect(result.current.resolved).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(window.localStorage.getItem('rh-theme')).toBe('light');

    act(() => result.current.cycle());
    expect(result.current.mode).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');

    act(() => result.current.cycle());
    expect(result.current.mode).toBe('system');
    expect(result.current.resolved).toBe('dark');
  });

  it('restores the stored mode on start', () => {
    mockMatchMedia(false);
    window.localStorage.setItem('rh-theme', 'dark');
    const { result } = renderHook(() => useTheme(), { wrapper });

    expect(result.current.mode).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('reacts to system preference changes while in system mode', () => {
    const media = mockMatchMedia(false);
    const { result } = renderHook(() => useTheme(), { wrapper });
    expect(result.current.resolved).toBe('light');

    act(() => media.setMatches(true));
    expect(result.current.resolved).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
