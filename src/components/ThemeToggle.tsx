import { useTheme, type ThemeMode } from '../theme/ThemeContext';

const MODE_LABELS: Record<ThemeMode, string> = {
  system: 'системная',
  light: 'светлая',
  dark: 'тёмная',
};

function ThemeIcon({ mode }: { mode: ThemeMode }) {
  if (mode === 'light') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    );
  }
  if (mode === 'dark') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </svg>
  );
}

export function ThemeToggle() {
  const { mode, resolved, cycle } = useTheme();
  const label = `Тема оформления: ${MODE_LABELS[mode]} (сейчас ${resolved === 'dark' ? 'тёмная' : 'светлая'}). Нажмите, чтобы переключить`;

  return (
    <button type="button" className="icon-button" aria-label={label} title={label} onClick={cycle}>
      <ThemeIcon mode={mode} />
    </button>
  );
}
