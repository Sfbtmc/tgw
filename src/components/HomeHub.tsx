import { useState } from 'react';
import { ArrowRight, BookOpen, ExternalLink, MapPin } from 'lucide-react';
import type { HistoryEntry, WikiHubData } from '../types/wiki';

interface HomeHubProps {
  hub: WikiHubData;
  history: HistoryEntry[];
  onSelectPage: (title: string) => void;
  onOpenSearch: () => void;
}

const HERO_IMG = '/src/assets/images/codex_hero_tabletop_1796807064731.jpg';
const ARCANE_IMG = '/src/assets/images/codex_arcane_study_1796807065614.jpg';
const ATLAS_IMG = '/src/assets/images/codex_cartography_atlas_1796807065667.jpg';

function ResilientImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EBE5D9] dark:bg-[#1E1B18] text-stone-500 dark:text-stone-400 p-6 ${className || ''}`}
      >
        <BookOpen className="w-8 h-8 mb-2 opacity-60" />
        <span className="font-display text-lg text-center">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function HomeHub({
  hub,
  history,
  onSelectPage,
  onOpenSearch,
}: HomeHubProps) {
  return (
    <div className="space-y-12">
      {/* Editorial Split Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between py-2 space-y-6">
          <div className="space-y-4">
            <p className="text-xs uppercase tracking-widest text-stone-600 dark:text-stone-400">
              Справочник редакции D&amp;D · Живая синхронизация
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-stone-900 dark:text-[#F0EBE1] leading-[1.08] text-balance">
              Вики The Great Way
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-stone-700 dark:text-stone-300">
              {hub.introParagraphs[0]}
            </p>
          </div>

          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onSelectPage('Классы')}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-[#9A3412] hover:bg-[#7C2D12] dark:bg-[#C2410C] dark:hover:bg-[#9A3412] text-white text-sm font-medium transition-colors whitespace-nowrap"
              >
                <span>Открыть классы</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onSelectPage('Расы')}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg border border-[#E2DACB] dark:border-[#2C2825] bg-[#F3EFE6] dark:bg-[#1B1917] hover:border-[#9A3412] dark:hover:border-[#EA580C] text-stone-900 dark:text-stone-100 text-sm font-medium transition-colors whitespace-nowrap"
              >
                <span>Выбрать расу</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectPage('Путеводитель: Введение в мир')}
                className="inline-flex items-center gap-1.5 py-2 text-sm font-medium text-[#9A3412] dark:text-[#FB923C] hover:underline whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4" />
                <span>Путеводитель новичка</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectPage('Карта:Мира')}
                className="inline-flex items-center gap-1.5 py-2 text-sm font-medium text-stone-700 dark:text-stone-300 hover:text-[#9A3412] dark:hover:text-[#FB923C] hover:underline whitespace-nowrap"
              >
                <MapPin className="w-4 h-4" />
                <span>Карта мира</span>
              </button>
            </div>

            <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-400 max-w-xl">
              {hub.disclaimer}
            </p>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl overflow-hidden border border-[#E2DACB] dark:border-[#2C2825] bg-[#EBE5D9] dark:bg-[#1B1917] min-h-[240px]">
          <ResilientImage
            src={HERO_IMG}
            alt="Хроники и картографические записи The Great Way"
            className="w-full h-full lg:h-full object-cover"
          />
        </div>
      </section>

      {/* Operational Utility Ribbon */}
      <section
        aria-label="Сводка базы знаний"
        className="py-4 px-5 rounded-lg border border-[#E2DACB] dark:border-[#2C2825] bg-[#F3EFE6]/60 dark:bg-[#1B1917] flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm text-stone-700 dark:text-stone-300"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            <strong className="font-mono-num font-semibold text-stone-900 dark:text-[#F0EBE1]">
              {hub.stats.articles.toLocaleString('ru-RU')}
            </strong>{' '}
            статей
          </span>
          <span aria-hidden="true" className="text-stone-400">
            ·
          </span>
          <span>
            <strong className="font-mono-num font-semibold text-stone-900 dark:text-[#F0EBE1]">
              {hub.groups.reduce((acc, group) => acc + group.items.length, 0)}
            </strong>{' '}
            разделов и глав
          </span>
          <span aria-hidden="true" className="text-stone-400">
            ·
          </span>
          <span>
            <strong className="font-mono-num font-semibold text-stone-900 dark:text-[#F0EBE1]">
              {hub.stats.images.toLocaleString('ru-RU')}
            </strong>{' '}
            иллюстраций
          </span>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onOpenSearch}
            className="font-medium text-[#9A3412] dark:text-[#FB923C] hover:underline whitespace-nowrap"
          >
            Найти в архиве
          </button>
          <a
            href={hub.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 whitespace-nowrap"
          >
            <span>Источник Fandom</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </section>

      {/* Editorial Feature Pair */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <article className="rounded-xl border border-[#E2DACB] dark:border-[#2C2825] bg-[#FBF9F5] dark:bg-[#171513] overflow-hidden flex flex-col">
          <div className="aspect-[16/9] overflow-hidden bg-[#EBE5D9] dark:bg-[#1B1917]">
            <ResilientImage
              src={ARCANE_IMG}
              alt="Алхимические сосуды и гримуар"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 flex-1 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-widest text-stone-600 dark:text-stone-400">
                Механики и развитие
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-semibold text-stone-900 dark:text-[#F0EBE1]">
                Школы магии, способности и ремёсла
              </h2>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                Удобный каталог заклинаний, пассивных и активных навыков, бардовских песен и алхимических зелий без лишнего шума.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 pt-2 border-t border-[#E2DACB] dark:border-[#2C2825] text-sm font-medium">
              <button
                type="button"
                onClick={() => onSelectPage('Школы заклинаний')}
                className="text-[#9A3412] dark:text-[#FB923C] hover:underline"
              >
                Школы заклинаний
              </button>
              <span aria-hidden="true" className="text-stone-400">
                ·
              </span>
              <button
                type="button"
                onClick={() => onSelectPage('Способности')}
                className="text-[#9A3412] dark:text-[#FB923C] hover:underline"
              >
                Способности
              </button>
              <span aria-hidden="true" className="text-stone-400">
                ·
              </span>
              <button
                type="button"
                onClick={() => onSelectPage('Зелья')}
                className="text-[#9A3412] dark:text-[#FB923C] hover:underline"
              >
                Зелья
              </button>
            </div>
          </div>
        </article>

        <article className="rounded-xl border border-[#E2DACB] dark:border-[#2C2825] bg-[#FBF9F5] dark:bg-[#171513] overflow-hidden flex flex-col">
          <div className="aspect-[16/9] overflow-hidden bg-[#EBE5D9] dark:bg-[#1B1917]">
            <ResilientImage
              src={ATLAS_IMG}
              alt="Рукописная карта мира и измерительные приборы"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 flex-1 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-widest text-stone-600 dark:text-stone-400">
                География и лор
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-semibold text-stone-900 dark:text-[#F0EBE1]">
                Атлас мира, государства и пантеон
              </h2>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                Интерактивная карта со столицами, деревнями и ключевыми ориентирами, а также статьи о державах, гильдиях и божествах.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 pt-2 border-t border-[#E2DACB] dark:border-[#2C2825] text-sm font-medium">
              <button
                type="button"
                onClick={() => onSelectPage('Карта:Мира')}
                className="text-[#9A3412] dark:text-[#FB923C] hover:underline"
              >
                Открыть карту
              </button>
              <span aria-hidden="true" className="text-stone-400">
                ·
              </span>
              <button
                type="button"
                onClick={() => onSelectPage('Государства')}
                className="text-[#9A3412] dark:text-[#FB923C] hover:underline"
              >
                Государства
              </button>
              <span aria-hidden="true" className="text-stone-400">
                ·
              </span>
              <button
                type="button"
                onClick={() => onSelectPage('Божества')}
                className="text-[#9A3412] dark:text-[#FB923C] hover:underline"
              >
                Божества
              </button>
            </div>
          </div>
        </article>
      </section>

      {/* Complete 24-section Directory */}
      <section id="directory-section" className="space-y-8">
        <div className="border-b border-[#E2DACB] dark:border-[#2C2825] pb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-stone-600 dark:text-stone-400">
              Полный указатель
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold text-stone-900 dark:text-[#F0EBE1]">
              Все разделы кодекса
            </h2>
          </div>
          {history.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-600 dark:text-stone-400">
              <span>Недавно:</span>
              {history.slice(0, 3).map((entry, idx) => (
                <span key={entry.title} className="inline-flex items-center gap-2">
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <button
                    type="button"
                    onClick={() => onSelectPage(entry.title)}
                    className="font-medium text-[#9A3412] dark:text-[#FB923C] hover:underline"
                  >
                    {entry.title}
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {hub.groups.map((group, groupIdx) => (
            <div key={group.id} className="space-y-3">
              <div>
                <h3 className="font-display text-2xl font-semibold text-stone-900 dark:text-[#F0EBE1]">
                  0{groupIdx + 1}. {group.title}
                </h3>
                <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                  {group.subtitle}
                </p>
              </div>

              <div className="divide-y divide-[#E2DACB] dark:divide-[#2C2825] border-t border-b border-[#E2DACB] dark:border-[#2C2825]">
                {group.items.map((item) => (
                  <button
                    key={item.pageTitle}
                    type="button"
                    onClick={() => onSelectPage(item.pageTitle)}
                    className="w-full py-3 px-2 flex items-start justify-between gap-4 text-left hover:bg-[#F3EFE6]/70 dark:hover:bg-[#1B1917] transition-colors group"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-stone-900 dark:text-[#F0EBE1] group-hover:text-[#9A3412] dark:group-hover:text-[#FB923C]">
                        {item.title}
                      </div>
                      <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 mt-0.5 text-stone-400 group-hover:text-[#9A3412] dark:group-hover:text-[#FB923C] shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
