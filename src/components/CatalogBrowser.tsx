import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import type { CatalogItem, WikiArticleData } from '../types/wiki';
import { filterCatalogItems } from '../utils/bookmarks';

interface CatalogBrowserProps {
  article: WikiArticleData;
  hideMissingDefault: boolean;
  onToggleHideMissing: (hide: boolean) => void;
  onSelectPage: (title: string) => void;
}

export function CatalogBrowser({
  article,
  hideMissingDefault,
  onToggleHideMissing,
  onSelectPage,
}: CatalogBrowserProps) {
  const [localQuery, setLocalQuery] = useState('');
  const [tagFilter, setTagFilter] = useState<'all' | 'playable' | 'non_playable'>('all');

  const hasRaceTags = useMemo(
    () => article.catalogItems.some((item) => item.tag === 'playable' || item.tag === 'non_playable'),
    [article.catalogItems],
  );

  const hasMissingItems = useMemo(
    () => article.catalogItems.some((item) => !item.exists),
    [article.catalogItems],
  );

  const filteredItems = useMemo(
    () =>
      filterCatalogItems(article.catalogItems, {
        query: localQuery,
        hideMissing: hasMissingItems ? hideMissingDefault : false,
        tagFilter: hasRaceTags ? tagFilter : 'all',
      }),
    [article.catalogItems, localQuery, hideMissingDefault, hasMissingItems, hasRaceTags, tagFilter],
  );

  const groupedSections = useMemo(() => {
    const map = new Map<string, CatalogItem[]>();
    for (const item of filteredItems) {
      const list = map.get(item.section) || [];
      list.push(item);
      map.set(item.section, list);
    }
    return Array.from(map.entries());
  }, [filteredItems]);

  const existingCount = useMemo(
    () => article.catalogItems.filter((item) => item.exists).length,
    [article.catalogItems],
  );

  return (
    <div className="space-y-8">
      {/* Toolbar: live filter + segmented toggles */}
      <div className="p-4 rounded-lg border border-[#E2DACB] dark:border-[#2C2825] bg-[#F3EFE6]/60 dark:bg-[#1B1917] space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-stone-500 dark:text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <label htmlFor="catalog-filter-input" className="sr-only">
              Фильтр записей в разделе {article.title}
            </label>
            <input
              id="catalog-filter-input"
              type="text"
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
              placeholder={`Фильтр внутри «${article.title}»...`}
              className="w-full pl-9 pr-3 py-2 min-h-[40px] rounded-md border border-[#E2DACB] dark:border-[#2C2825] bg-[#FBF9F5] dark:bg-[#121110] text-sm text-stone-900 dark:text-[#F0EBE1] placeholder:text-stone-500 dark:placeholder:text-stone-400 focus:border-[#9A3412] dark:focus:border-[#FB923C]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasRaceTags && (
              <div className="flex items-center gap-1 p-1 rounded-md border border-[#E2DACB] dark:border-[#2C2825] bg-[#FBF9F5] dark:bg-[#121110]">
                <button
                  type="button"
                  onClick={() => setTagFilter('all')}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    tagFilter === 'all'
                      ? 'bg-[#9A3412] dark:bg-[#C2410C] text-white'
                      : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
                  }`}
                >
                  Все типы
                </button>
                <button
                  type="button"
                  onClick={() => setTagFilter('playable')}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    tagFilter === 'playable'
                      ? 'bg-[#9A3412] dark:bg-[#C2410C] text-white'
                      : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
                  }`}
                >
                  Игровые (и)
                </button>
                <button
                  type="button"
                  onClick={() => setTagFilter('non_playable')}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    tagFilter === 'non_playable'
                      ? 'bg-[#9A3412] dark:bg-[#C2410C] text-white'
                      : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
                  }`}
                >
                  Неигровые (н)
                </button>
              </div>
            )}

            {hasMissingItems && (
              <div className="flex items-center gap-1 p-1 rounded-md border border-[#E2DACB] dark:border-[#2C2825] bg-[#FBF9F5] dark:bg-[#121110]">
                <button
                  type="button"
                  onClick={() => onToggleHideMissing(true)}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    hideMissingDefault
                      ? 'bg-stone-800 dark:bg-stone-200 text-white dark:text-stone-900'
                      : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
                  }`}
                >
                  Только готовые
                </button>
                <button
                  type="button"
                  onClick={() => onToggleHideMissing(false)}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    !hideMissingDefault
                      ? 'bg-stone-800 dark:bg-stone-200 text-white dark:text-stone-900'
                      : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
                  }`}
                >
                  Все ({article.catalogItems.length})
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="text-xs text-stone-600 dark:text-stone-400">
          Показано{' '}
          <span className="font-mono-num font-semibold text-stone-800 dark:text-stone-200">
            {filteredItems.length}
          </span>{' '}
          из{' '}
          <span className="font-mono-num">
            {article.catalogItems.length}
          </span>{' '}
          записей
          <span aria-hidden="true"> · </span>
          Заполнено статей:{' '}
          <span className="font-mono-num font-semibold text-stone-800 dark:text-stone-200">
            {existingCount}
          </span>
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="p-8 rounded-lg border border-[#E2DACB] dark:border-[#2C2825] text-center space-y-2">
          <p className="text-sm font-medium text-stone-800 dark:text-stone-200">
            Подходящих записей не найдено
          </p>
          <p className="text-xs text-stone-600 dark:text-stone-400">
            Сбросьте фильтр или переключите режим «Все», чтобы увидеть ещё не написанные статьи.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {groupedSections.map(([sectionName, items]) => (
            <section key={sectionName} className="space-y-3">
              <div className="flex items-baseline justify-between border-b border-[#E2DACB] dark:border-[#2C2825] pb-2">
                <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-[#F0EBE1]">
                  {sectionName}
                </h2>
                <span className="font-mono-num text-xs text-stone-600 dark:text-stone-400">
                  {items.length}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {items.map((item, idx) => {
                  const statusLabel =
                    item.tag === 'playable'
                      ? 'Игровая'
                      : item.tag === 'non_playable'
                        ? 'Неигровая'
                        : item.tag === 'wip'
                          ? 'В работе'
                          : item.exists
                            ? 'Статья'
                            : 'Не написана';

                  if (!item.exists || !item.targetPage) {
                    return (
                      <div
                        key={`${sectionName}-${item.title}-${idx}`}
                        className="p-3.5 rounded-lg border border-dashed border-[#E2DACB] dark:border-[#2C2825] flex flex-col justify-between gap-1.5"
                      >
                        <div className="font-medium text-sm text-stone-700 dark:text-stone-300">
                          {item.title}
                        </div>
                        <div className="text-xs text-stone-600 dark:text-stone-400">
                          {statusLabel}
                          {item.meta ? ` · ${item.meta}` : ''}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <button
                      key={`${sectionName}-${item.title}-${idx}`}
                      type="button"
                      onClick={() => onSelectPage(item.targetPage!)}
                      className="p-3.5 rounded-lg border border-[#E2DACB] dark:border-[#2C2825] bg-[#FBF9F5] dark:bg-[#171513] hover:border-[#9A3412] dark:hover:border-[#EA580C] hover:bg-[#F3EFE6]/50 dark:hover:bg-[#1B1917] text-left transition-colors group flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="font-medium text-sm text-stone-900 dark:text-[#F0EBE1] group-hover:text-[#9A3412] dark:group-hover:text-[#FB923C]">
                          {item.title}
                        </div>
                        <div className="text-xs text-stone-600 dark:text-stone-400 line-clamp-2">
                          {statusLabel}
                          {item.meta ? ` · ${item.meta}` : ''}
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 mt-0.5 text-stone-500 dark:text-stone-400 group-hover:text-[#9A3412] dark:group-hover:text-[#FB923C] shrink-0" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
