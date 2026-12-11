import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FileText, ShieldCheck, Trash2, X } from 'lucide-react';

export type LegalTab = 'privacy' | 'terms';

interface LegalInfoModalProps {
  open: boolean;
  initialTab?: LegalTab;
  onClose: () => void;
  onDeleteAllLocalData: () => Promise<void> | void;
}

export function LegalInfoModal({
  open,
  initialTab = 'privacy',
  onClose,
  onDeleteAllLocalData,
}: LegalInfoModalProps) {
  const [activeTab, setActiveTab] = useState<LegalTab>(initialTab);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deletedNotice, setDeletedNotice] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setConfirmingDelete(false);
      setDeletedNotice(false);
      setTimeout(() => closeBtnRef.current?.focus(), 20);
    }
  }, [open, initialTab]);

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

  if (!open) return null;

  const handleConfirmDelete = async () => {
    await onDeleteAllLocalData();
    setConfirmingDelete(false);
    setDeletedNotice(true);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Правовая информация, конфиденциальность и лицензии"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/65 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-xl border border-[#E2DACB] dark:border-[#2C2825] bg-[#FBF9F5] dark:bg-[#171513] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#E2DACB] dark:border-[#2C2825]">
          <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-[#F0EBE1]">
            Правовая информация и данные
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно правовой информации"
            className="inline-flex items-center justify-center w-9 h-9 rounded-md text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white hover:bg-[#F3EFE6] dark:hover:bg-[#24211E] transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Разделы правовой информации"
          className="flex items-center gap-2 px-5 pt-3 border-b border-[#E2DACB] dark:border-[#2C2825] bg-[#F3EFE6]/50 dark:bg-[#1B1917]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'privacy'}
            onClick={() => setActiveTab('privacy')}
            className={`inline-flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'privacy'
                ? 'border-[#9A3412] dark:border-[#FB923C] text-[#9A3412] dark:text-[#FB923C]'
                : 'border-transparent text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
            }`}
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Конфиденциальность и данные</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'terms'}
            onClick={() => setActiveTab('terms')}
            className={`inline-flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'terms'
                ? 'border-[#9A3412] dark:border-[#FB923C] text-[#9A3412] dark:text-[#FB923C]'
                : 'border-transparent text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>Соглашение и лицензии</span>
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          {activeTab === 'privacy' ? (
            <>
              <section className="space-y-2">
                <h3 className="font-display text-xl font-semibold text-stone-900 dark:text-[#F0EBE1]">
                  Политика конфиденциальности
                </h3>
                <p>
                  Справочник «The Great Way» не требует регистрации и не собирает, не хранит на сервере и не передаёт третьим лицам ваши персональные данные (имя, телефон, электронную почту или иные сведения).
                </p>
                <p>
                  Поисковые запросы и запросы статей обрабатываются сервером только для получения публичных материалов вики <span className="font-medium text-stone-900 dark:text-[#F0EBE1]">tgw.fandom.com</span> без привязки к профилю пользователя.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-display text-xl font-semibold text-stone-900 dark:text-[#F0EBE1]">
                  Локальное хранилище и файлы cookie
                </h3>
                <p>
                  Сайт не использует рекламные, маркетинговые или аналитические файлы cookie и сторонние трекеры.
                </p>
                <p>
                  Для работы личных закладок, истории прочитанных статей, выбранной темы оформления, размера шрифта и офлайн-доступа (PWA) используются исключительно локальное хранилище браузера (<code className="px-1 py-0.5 rounded bg-[#F3EFE6] dark:bg-[#24211E] text-xs">localStorage</code>) и локальный кэш Service Worker на вашем устройстве.
                </p>
              </section>

              <section className="p-4 rounded-lg border border-[#E2DACB] dark:border-[#2C2825] bg-[#F3EFE6]/60 dark:bg-[#1B1917] space-y-3">
                <div className="space-y-1">
                  <h3 className="font-display text-lg font-semibold text-stone-900 dark:text-[#F0EBE1]">
                    Удаление локальных данных
                  </h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400">
                    Вы можете в любой момент полностью удалить закладки, историю просмотров, настройки темы/шрифта и офлайн-кэш с этого устройства.
                  </p>
                </div>

                {deletedNotice && (
                  <p
                    role="status"
                    className="text-xs font-medium text-emerald-800 dark:text-emerald-300"
                  >
                    Все локальные данные и кэш успешно удалены.
                  </p>
                )}

                {!confirmingDelete ? (
                  <button
                    type="button"
                    onClick={() => {
                      setDeletedNotice(false);
                      setConfirmingDelete(true);
                    }}
                    className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg border border-red-300 dark:border-red-800/70 bg-white dark:bg-[#121110] text-red-800 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-semibold transition-colors"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    <span>Удалить мои локальные данные</span>
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleConfirmDelete}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold transition-colors"
                    >
                      <span>Подтвердить удаление</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete(false)}
                      className="px-3.5 py-2 min-h-[40px] rounded-lg border border-[#E2DACB] dark:border-[#2C2825] bg-white dark:bg-[#121110] text-stone-700 dark:text-stone-200 text-xs font-medium hover:bg-[#EBE5D9] dark:hover:bg-[#24211E] transition-colors"
                    >
                      Отмена
                    </button>
                  </div>
                )}
              </section>
            </>
          ) : (
            <>
              <section className="space-y-2">
                <h3 className="font-display text-xl font-semibold text-stone-900 dark:text-[#F0EBE1]">
                  Пользовательское соглашение
                </h3>
                <p>
                  Настоящий сайт является некоммерческим фанатским справочником (вики-ридером) по игровой D&amp;D-редакции «The Great Way». На сайте не осуществляется продажа товаров, приём платежей и email-рассылка.
                </p>
                <p>
                  Материалы статей, таблиц, классов, рас и карты мира предоставляются в ознакомительных и игровых целях «как есть». Окончательные правила и спорные игровые ситуации уточняются у мастеров вашего сервера.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-display text-xl font-semibold text-stone-900 dark:text-[#F0EBE1]">
                  Лицензии и источники материалов
                </h3>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>Шрифты интерфейса:</strong>{' '}
                    <em>Cormorant Garamond</em>, <em>Manrope</em> и <em>JetBrains Mono</em> подключаются через Google Fonts по открытой лицензии{' '}
                    <strong>SIL Open Font License (OFL 1.1)</strong>.
                  </li>
                  <li>
                    <strong>Иконки:</strong> библиотека <em>Lucide</em> используется по свободной лицензии <strong>ISC</strong>.
                  </li>
                  <li>
                    <strong>Материалы и иллюстрации вики:</strong> загружаются напрямую с публичной вики{' '}
                    <a
                      href="https://tgw.fandom.com/ru/wiki/The_Great_Way_%D0%B2%D0%B8%D0%BA%D0%B8:Great_Way"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#9A3412] dark:text-[#FB923C] underline"
                    >
                      tgw.fandom.com
                    </a>{' '}
                    (условия контента сообщества Fandom — <strong>CC BY-SA 3.0</strong>; прямая ссылка на оригинал указана в каждой статье).
                  </li>
                  <li>
                    <strong>Путеводитель новичка:</strong> текст встроенного руководства «The Great Way» воспроизводится с сохранением раздела «Об издании» и указанием авторов и редакторов.
                  </li>
                </ul>
              </section>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
