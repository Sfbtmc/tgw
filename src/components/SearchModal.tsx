import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Loader2, Search, X } from 'lucide-react';
import type { WikiSearchResult } from '../types/wiki';

interface SearchModalProps {
  open: boolean;
  initialQuery?: string;
  onClose: () => void;
  onSelectPage: (title: string) => void;
}

const QUICK_SUGGESTIONS = [
  'Расы',
  'Классы',
  'Школы заклинаний',
  'Аарококры',
  'Бард',
  'Божества',
  'Виды оружия',
  'Карта:Мира',
];

export function SearchModal({
  open,
  initialQuery = '',
  onClose,
  onSelectPage,
}: SearchModalProps) {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<WikiSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      if (initialQuery) setQuery(initialQuery);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open, initialQuery]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setError(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/wiki/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal },
        );
        if (!res.ok) throw new Error('Не удалось выполнить поиск');
        const data = (await res.json()) as { results?: WikiSearchResult[] };
        setResults(data.results || []);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setError('Ошибка связи с базой вики. Попробуйте ещё раз.');
        }
      } finally {
        setLoading(false);
      }
    }, 240);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  if (!open) return null;

  const handleSelect = (title: string) => {
    onSelectPage(title);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Поиск по кодексу The Great Way"
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-stone-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl border border-[#E2DACB] dark:border-[#2C2825] bg-[#FBF9F5] dark:bg-[#171513] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[#E2DACB] dark:border-[#2C2825]">
          <Search className="w-5 h-5 text-stone-500 dark:text-stone-400 shrink-0" aria-hidden="true" />
          <label htmlFor="codex-global-search" className="sr-only">
            Поиск статей по кодексу
          </label>
          <input
            ref={inputRef}
            id="codex-global-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Введите название расы, класса, заклинания или навыка..."
            className="w-full bg-transparent text-base text-stone-900 dark:text-[#F0EBE1] placeholder:text-stone-500 dark:placeholder:text-stone-400"
          />
          {loading && <Loader2 className="w-4 h-4 animate-spin text-[#9A3412] dark:text-[#FB923C] shrink-0" aria-hidden="true" />}
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть поиск"
            className="inline-flex items-center justify-center w-9 h-9 rounded-md text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white hover:bg-[#F3EFE6] dark:hover:bg-[#24211E]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-4">
          {!query.trim() ? (
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400">
                Быстрый переход
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {QUICK_SUGGESTIONS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => handleSelect(item)}
                    className="flex items-center justify-between px-3 py-2.5 rounded-lg border border-[#E2DACB] dark:border-[#2C2825] bg-[#F3EFE6]/50 dark:bg-[#1B1917] hover:border-[#9A3412] dark:hover:border-[#EA580C] text-left text-sm font-medium text-stone-800 dark:text-stone-200 transition-colors"
                  >
                    <span>{item}</span>
                    <ArrowRight className="w-4 h-4 text-stone-500 dark:text-stone-400" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          ) : error ? (
            <p className="py-6 text-center text-sm text-red-700 dark:text-red-400">
              {error}
            </p>
          ) : results.length === 0 && !loading ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm font-medium text-stone-700 dark:text-stone-300">
                По запросу «{query}» ничего не найдено
              </p>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                Попробуйте сократить слово или проверить написание.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#E2DACB] dark:divide-[#2C2825]">
              {results.map((item) => (
                <li key={item.pageid}>
                  <button
                    type="button"
                    onClick={() => handleSelect(item.title)}
                    className="w-full py-3 px-2 text-left hover:bg-[#F3EFE6] dark:hover:bg-[#1B1917] rounded-md transition-colors group"
                  >
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="font-display text-lg font-semibold text-stone-900 dark:text-[#F0EBE1] group-hover:text-[#9A3412] dark:group-hover:text-[#FB923C]">
                        {item.title}
                      </span>
                      <span className="font-mono-num text-xs text-stone-600 dark:text-stone-400 shrink-0">
                        {item.wordcount} сл.
                      </span>
                    </div>
                    {item.snippet && (
                      <p className="mt-1 text-xs text-stone-600 dark:text-stone-400 line-clamp-2">
                        {item.snippet}
                      </p>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
