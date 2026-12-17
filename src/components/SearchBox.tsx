import Fuse from 'fuse.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { SearchItem } from '~/lib/searchItems';

interface Props {
  items: SearchItem[];
  placeholder: string;
}

export default function SearchBox({ items, placeholder }: Props) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function focusSearch(event: globalThis.KeyboardEvent) {
      if (event.key !== '/' || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof HTMLElement &&
        (event.target.isContentEditable || event.target.closest('input, textarea, select'))) return;
      event.preventDefault();
      inputRef.current?.focus();
    }
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, []);

  const fuse = useMemo(
    () =>
      new Fuse(items, {
        keys: ['title', 'subtitle', 'haystack'],
        threshold: 0.34,
        ignoreLocation: true,
      }),
    [items],
  );

  const results = useMemo(() => {
    if (!query.trim()) return [];
    return fuse.search(query).slice(0, 8).map((r) => r.item);
  }, [query, fuse]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, []);

  useEffect(() => {
    if (results.length === 0) {
      setActiveIndex(-1);
      return;
    }
    if (activeIndex >= results.length) {
      setActiveIndex(results.length - 1);
    }
  }, [results, activeIndex]);

  const inputId = 'search-input';
  const listboxId = 'search-results';
  const activeDescendant = activeIndex >= 0 ? `${listboxId}-${activeIndex}` : undefined;
  const expanded = open && results.length > 0;

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (results.length === 0) {
      if (e.key === 'Escape') {
        setOpen(false);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActiveIndex((i) => (i + 1) % results.length);
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
      setActiveIndex((i) => (i <= 0 ? results.length - 1 : i - 1));
      return;
    }

    if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      window.location.assign(results[activeIndex].href);
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      setActiveIndex(-1);
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <label className="sr-only" htmlFor={inputId}>
        {placeholder}
      </label>
      <div className="search-field">
        <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="7" /><path d="m16 16 5 5" />
        </svg>
        <input
          ref={inputRef}
          aria-keyshortcuts="/"
          id={inputId}
          type="search"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={expanded}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={activeDescendant}
          value={query}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActiveIndex(-1);
          }}
          placeholder={placeholder}
          className="w-full min-w-0 bg-transparent text-base focus:outline-none"
          autoComplete="off"
        />
        <kbd aria-hidden="true">/</kbd>
      </div>
      {expanded && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 z-20 mt-2 max-h-80 overflow-auto rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-1 shadow-soft"
        >
          {results.map((item, index) => {
            const active = index === activeIndex;
            return (
              <li key={`${item.type}-${item.id}`}>
                <a
                  id={`${listboxId}-${index}`}
                  role="option"
                  aria-selected={active}
                  href={item.href}
                  onMouseEnter={() => setActiveIndex(index)}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm ${
                    active
                      ? 'bg-[var(--wash)]'
                      : 'hover:bg-[var(--wash)]'
                  }`}
                >
                  <span className="text-xl" aria-hidden="true">
                    {item.emoji}
                  </span>
                  <span className="flex flex-col">
                    <span className="font-medium">{item.title}</span>
                    <span className="text-xs text-ink-muted">{item.subtitle}</span>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
