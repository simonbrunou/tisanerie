import { useEffect, useState } from 'react';

interface Props {
  labels: {
    light: string;
    dark: string;
  };
}

export default function ThemeToggle({ labels }: Props) {
  const [dark, setDark] = useState<boolean>(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains('dark'));
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light');
    } catch {}
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className="grid size-10 cursor-pointer place-items-center rounded-full hover:bg-[var(--wash)]"
      aria-label={dark ? labels.light : labels.dark}
      aria-pressed={dark}
    >
      <svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none"
        strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path className="dark:hidden" d="M20.9 14A9 9 0 0 1 10 3.1 9 9 0 1 0 20.9 14Z" />
        <path className="hidden dark:block" d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0" />
      </svg>
    </button>
  );
}
