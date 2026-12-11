import { useState } from 'react';
import { ArrowRight, Bookmark, Clock, Trash2 } from 'lucide-react';
import type { BookmarkEntry, HistoryEntry } from '../types/wiki';

interface BookmarksViewProps {
  bookmarks: BookmarkEntry[];
  history: HistoryEntry[];
  onSelectPage: (title: string) => void;
  onRemoveBookmark: (title: string) => void;
  onClearHistory: () => void;
  onDeleteAllLocalData: () => Promise<void> | void;
}

export function BookmarksView({
  bookmarks,
  history,
  onSelectPage,
  onRemoveBookmark,
  onClearHistory,
  onDeleteAllLocalData,
}: BookmarksViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const handleConfirmReset = async () => {
    await onDeleteAllLocalData();
    setConfirmReset(false);
    setResetDone(true);
  };

  return (
    <div className="space-y-10">
      <header className="border-b border-[#E2DACB] dark:border-[#2C2825] pb-6">
        <p className="text-xs uppercase tracking-widest text-stone-600 dark:text-stone-400">
          Личный справочник игрока
        </p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-[#F0EBE1] text-balance">
          Закладки отряда и история чтения
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-stone-600 dark:text-stone-400">
          Сохраняйте расу, класс, боевые стойки и заклинания своего персонажа, чтобы мгновенно открывать их во время игровой сессии.
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-[#F0EBE1]">
          Сохранённые статьи ({bookmarks.length})
        </h2>

        {bookmarks.length === 0 ? (
          <div className="p-8 rounded-lg border border-[#E2DACB] dark:border-[#2C2825] bg-[#F3EFE6]/50 dark:bg-[#1B1917] text-center space-y-3">
            <Bookmark className="w-7 h-7 mx-auto text-stone-500 dark:text-stone-400" aria-hidden="true" />
            <p className="text-sm font-medium text-stone-800 dark:text-stone-200">
              Закладок пока нет
            </p>
            <p className="text-xs text-stone-600 dark:text-stone-400 max-w-md mx-auto">
              Откройте любую статью — например, «Расы» или «Классы» — и нажмите кнопку «В закладки», чтобы закрепить её здесь.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onSelectPage('Классы')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#9A3412] hover:bg-[#7C2D12] dark:bg-[#C2410C] dark:hover:bg-[#9A3412] text-white text-sm font-medium transition-colors"
              >
                <span>Открыть классы</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {bookmarks.map((item) => (
              <div
                key={item.title}
                className="flex items-center justify-between gap-3 p-4 rounded-lg border border-[#E2DACB] dark:border-[#2C2825] bg-[#F3EFE6]/40 dark:bg-[#1B1917]"
              >
                <button
                  type="button"
                  onClick={() => onSelectPage(item.title)}
                  className="min-w-0 flex-1 text-left group"
                >
                  <div className="font-display text-xl font-semibold text-stone-900 dark:text-[#F0EBE1] group-hover:text-[#9A3412] dark:group-hover:text-[#FB923C] truncate">
                    {item.title}
                  </div>
                  <div className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                    {item.categoryHint} · Сохранено{' '}
                    {new Date(item.savedAt).toLocaleDateString('ru-RU')}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveBookmark(item.title)}
                  aria-label={`Удалить закладку ${item.title}`}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-md text-stone-600 dark:text-stone-400 hover:text-red-700 dark:hover:text-red-400 hover:bg-[#EBE5D9] dark:hover:bg-[#24211E] transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-[#F0EBE1]">
            Недавно просмотренные
          </h2>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="text-xs font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 underline"
            >
              Очистить историю
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <p className="text-sm text-stone-600 dark:text-stone-400">
            История просмотров появится по мере чтения статей.
          </p>
        ) : (
          <ul className="divide-y divide-[#E2DACB] dark:divide-[#2C2825] border-y border-[#E2DACB] dark:border-[#2C2825]">
            {history.map((entry) => (
              <li key={entry.title}>
                <button
                  type="button"
                  onClick={() => onSelectPage(entry.title)}
                  className="w-full py-3 px-2 flex items-center justify-between gap-4 text-left hover:bg-[#F3EFE6]/60 dark:hover:bg-[#1B1917] transition-colors"
                >
                  <span className="flex items-center gap-2.5 text-sm font-medium text-stone-800 dark:text-stone-200">
                    <Clock className="w-4 h-4 text-stone-500 dark:text-stone-400 shrink-0" aria-hidden="true" />
                    <span>{entry.title}</span>
                  </span>
                  <span className="font-mono-num text-xs text-stone-600 dark:text-stone-400 shrink-0">
                    {new Date(entry.visitedAt).toLocaleTimeString('ru-RU', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="p-4 rounded-lg border border-[#E2DACB] dark:border-[#2C2825] bg-[#F3EFE6]/40 dark:bg-[#1B1917] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold text-stone-900 dark:text-[#F0EBE1]">
            Управление локальными данными
          </h2>
          <p className="text-xs text-stone-600 dark:text-stone-400">
            Данные хранятся только на вашем устройстве. Вы можете полностью удалить закладки, историю, настройки и кэш.
          </p>
          {resetDone && (
            <p role="status" className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
              Локальные данные удалены.
            </p>
          )}
        </div>

        <div className="shrink-0">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => {
                setResetDone(false);
                setConfirmReset(true);
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg border border-red-300 dark:border-red-800/70 bg-white dark:bg-[#121110] text-red-800 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Удалить все данные</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-3.5 py-2 min-h-[40px] rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                Подтвердить
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3.5 py-2 min-h-[40px] rounded-lg border border-[#E2DACB] dark:border-[#2C2825] bg-white dark:bg-[#121110] text-stone-700 dark:text-stone-200 text-xs font-medium hover:bg-[#EBE5D9] dark:hover:bg-[#24211E] transition-colors whitespace-nowrap"
              >
                Отмена
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
