import { useEffect, useState, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Bookmark,
  ExternalLink,
  Search,
  X,
} from 'lucide-react';
import type { ReaderSettings, WikiArticleData, WikiImageItem } from '../types/wiki';
import { CatalogBrowser } from './CatalogBrowser';

interface ArticleReaderProps {
  article: WikiArticleData;
  isBookmarked: boolean;
  settings: ReaderSettings;
  canGoBack: boolean;
  onBack: () => void;
  onSelectPage: (title: string) => void;
  onToggleBookmark: (title: string) => void;
  onUpdateSettings: (next: Partial<ReaderSettings>) => void;
  onOpenSearchWithQuery: (q: string) => void;
}

export function ArticleReader({
  article,
  isBookmarked,
  settings,
  canGoBack,
  onBack,
  onSelectPage,
  onToggleBookmark,
  onUpdateSettings,
  onOpenSearchWithQuery,
}: ArticleReaderProps) {
  const [lightboxImage, setLightboxImage] = useState<WikiImageItem | null>(null);

  useEffect(() => {
    if (!lightboxImage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxImage(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxImage]);

  const handleProseClick = (e: MouseEvent<HTMLDivElement>) => {
    const target = (e.target as HTMLElement).closest('a[data-wiki-page]');
    if (target) {
      e.preventDefault();
      const page = target.getAttribute('data-wiki-page');
      if (page) {
        onSelectPage(page);
      }
    }
  };

  if (!article.exists) {
    return (
      <div className="max-w-2xl space-y-6">
        {canGoBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Назад</span>
          </button>
        )}

        <div className="p-8 rounded-xl border border-[#E2DACB] dark:border-[#2C2825] bg-[#F3EFE6]/60 dark:bg-[#1B1917] space-y-4">
          <p className="text-xs uppercase tracking-widest text-stone-600 dark:text-stone-400">
            Запись отсутствует на вики
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-[#F0EBE1] text-balance">
            {article.title}
          </h1>
          <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
            {article.excerpt} Вы можете поискать похожие упоминания в других разделах или проверить исходную страницу на Fandom.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenSearchWithQuery(article.title)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#9A3412] hover:bg-[#7C2D12] dark:bg-[#C2410C] dark:hover:bg-[#9A3412] text-white text-sm font-medium transition-colors"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>Искать упоминания</span>
            </button>
            <a
              href={article.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E2DACB] dark:border-[#2C2825] text-sm font-medium text-stone-700 dark:text-stone-200 hover:bg-[#EBE5D9] dark:hover:bg-[#24211E] transition-colors"
            >
              <span>Открыть на Fandom</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_240px] gap-10 items-start">
      <article className="min-w-0 max-w-3xl space-y-8">
        {/* Breadcrumb & Header */}
        <header className="space-y-4 border-b border-[#E2DACB] dark:border-[#2C2825] pb-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-600 dark:text-stone-400">
            {canGoBack && (
              <>
                <button
                  type="button"
                  onClick={onBack}
                  className="inline-flex items-center gap-1 font-medium text-[#9A3412] dark:text-[#FB923C] hover:underline"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Назад</span>
                </button>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span>Кодекс</span>
            <span aria-hidden="true">/</span>
            <span>
              {article.isGuidebook
                ? 'Путеводитель (PDF)'
                : article.isCatalog
                  ? 'Каталог раздела'
                  : 'Статья'}
            </span>
            {!article.isCatalog && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">
                  ~{article.readingTimeMinutes} мин чтения
                </span>
              </>
            )}
            {article.redirectedFrom && (
              <>
                <span aria-hidden="true">·</span>
                <span>Перенаправлено с «{article.redirectedFrom}»</span>
              </>
            )}
          </div>

          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-stone-900 dark:text-[#F0EBE1] leading-[1.1] text-balance">
            {article.title}
          </h1>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onToggleBookmark(article.title)}
              aria-pressed={isBookmarked}
              className={`inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg border text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                isBookmarked
                  ? 'border-[#9A3412] dark:border-[#EA580C] bg-[#9A3412]/10 dark:bg-[#EA580C]/15 text-[#9A3412] dark:text-[#FB923C]'
                  : 'border-[#E2DACB] dark:border-[#2C2825] bg-[#F3EFE6]/60 dark:bg-[#1B1917] text-stone-700 dark:text-stone-200 hover:border-stone-400'
              }`}
            >
              <Bookmark className="w-4 h-4" />
              <span>{isBookmarked ? 'В закладках' : 'В закладки'}</span>
            </button>

            <a
              href={article.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs sm:text-sm font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 whitespace-nowrap"
            >
              <span>
                {article.isGuidebook
                  ? 'Открыть PDF на Google Диске'
                  : 'Оригинал на Fandom'}
              </span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </header>

        {/* Structured Accession Attribute Grid */}
        {article.attributes.length > 0 && (
          <section
            aria-label="Ключевые характеристики"
            className="rounded-lg border border-[#E2DACB] dark:border-[#2C2825] bg-[#F3EFE6]/50 dark:bg-[#1B1917] overflow-hidden"
          >
            <dl className="divide-y divide-[#E2DACB] dark:divide-[#2C2825]">
              {article.attributes.map((attr) => (
                <div
                  key={attr.label}
                  className="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4"
                >
                  <dt className="text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 pt-0.5">
                    {attr.label}
                  </dt>
                  <dd
                    onClick={handleProseClick}
                    className="mt-1 sm:mt-0 sm:col-span-2 text-sm text-stone-900 dark:text-[#F0EBE1] leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: attr.valueHtml }}
                  />
                </div>
              ))}
            </dl>
          </section>
        )}

        {/* Catalog Mode vs Standard Prose Mode */}
        {article.isCatalog ? (
          <CatalogBrowser
            article={article}
            hideMissingDefault={settings.hideMissingInCatalogs}
            onToggleHideMissing={(hide) =>
              onUpdateSettings({ hideMissingInCatalogs: hide })
            }
            onSelectPage={onSelectPage}
          />
        ) : (
          <div
            onClick={handleProseClick}
            style={{
              ['--codex-font-size' as string]:
                settings.fontSize === 'large' ? '1.125rem' : '1rem',
            }}
            className="codex-prose max-w-prose"
            dangerouslySetInnerHTML={{ __html: article.html }}
          />
        )}

        {/* Extracted Gallery Strip (if gallery images exist) */}
        {article.images.length > 0 && (
          <section className="space-y-3 pt-4 border-t border-[#E2DACB] dark:border-[#2C2825]">
            <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-[#F0EBE1]">
              Иллюстрации ({article.images.length})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {article.images.map((img, idx) => (
                <button
                  key={img.src}
                  type="button"
                  onClick={() => setLightboxImage(img)}
                  aria-label={`Открыть иллюстрацию ${idx + 1}: ${img.alt}`}
                  className="group rounded-lg overflow-hidden border border-[#E2DACB] dark:border-[#2C2825] bg-[#F3EFE6] dark:bg-[#1B1917] text-left focus-visible:outline-2 focus-visible:outline-[#9A3412]"
                >
                  <div className="aspect-[4/3] overflow-hidden">
                    <img
                      src={img.src}
                      alt={img.alt}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const btn = e.currentTarget.closest('button');
                        if (btn) btn.style.display = 'none';
                      }}
                      className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                  </div>
                  {img.caption && (
                    <div className="px-2.5 py-2 text-xs text-stone-600 dark:text-stone-400 truncate">
                      {img.caption}
                    </div>
                  )}
                </button>
              ))}
            </div>
          </section>
        )}
      </article>

      {/* Right Sticky Margin Rail: Table of Contents & Related Links */}
      <aside className="hidden xl:block sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-1 space-y-6 text-sm">
        {article.toc.length > 0 && (
          <div className="space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Оглавление
            </h2>
            <ul className="space-y-1.5 border-l border-[#E2DACB] dark:border-[#2C2825] pl-3">
              {article.toc.map((item) => (
                <li
                  key={item.id}
                  style={{ paddingLeft: `${Math.max(0, item.level - 2) * 10}px` }}
                >
                  <a
                    href={`#${item.id}`}
                    className="block text-xs leading-snug text-stone-600 dark:text-stone-400 hover:text-[#9A3412] dark:hover:text-[#FB923C] transition-colors"
                  >
                    {item.text}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        {!article.isCatalog && article.relatedLinks.length > 0 && (
          <div className="space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              {article.isGuidebook ? 'Соседние главы' : 'Упоминается в статье'}
            </h2>
            <ul className="space-y-1">
              {article.relatedLinks.slice(0, 12).map((title) => (
                <li key={title}>
                  <button
                    type="button"
                    onClick={() => onSelectPage(title)}
                    className="text-left text-xs font-medium text-[#9A3412] dark:text-[#FB923C] hover:underline"
                  >
                    {title}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>

      {/* Image Lightbox */}
      {lightboxImage &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={lightboxImage.alt}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-stone-950/85 backdrop-blur-xs"
            onClick={() => setLightboxImage(null)}
          >
            <div
              className="relative max-w-4xl max-h-[90vh] flex flex-col items-center gap-3"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label="Закрыть изображение"
                className="self-end inline-flex items-center justify-center w-10 h-10 rounded-full bg-stone-900/90 text-white hover:bg-stone-800"
              >
                <X className="w-5 h-5" />
              </button>
              <img
                src={lightboxImage.src}
                alt={lightboxImage.alt}
                referrerPolicy="no-referrer"
                className="max-h-[78vh] max-w-full rounded-lg object-contain border border-stone-700"
              />
              {lightboxImage.caption && (
                <p className="text-sm text-stone-200 text-center">
                  {lightboxImage.caption}
                </p>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
