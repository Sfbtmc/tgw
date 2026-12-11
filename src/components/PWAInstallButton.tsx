import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWA';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'inline';
}

export function PWAInstallButton({
  variant = 'sidebar',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showManualGuide, setShowManualGuide] = useState(false);

  useEffect(() => {
    if (!showManualGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowManualGuide(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showManualGuide]);

  if (isInstalled) {
    return null;
  }

  const buttonClass =
    variant === 'sidebar'
      ? 'w-full inline-flex items-center justify-center gap-2 px-3 py-2 min-h-[40px] rounded-md border border-[#9A3412]/40 dark:border-[#EA580C]/50 bg-[#9A3412]/10 dark:bg-[#EA580C]/15 hover:bg-[#9A3412]/20 dark:hover:bg-[#EA580C]/25 text-[#9A3412] dark:text-[#FB923C] text-xs font-semibold transition-colors whitespace-nowrap'
      : 'inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-[#E2DACB] dark:border-[#2C2825] bg-[#F3EFE6] dark:bg-[#1B1917] hover:border-[#9A3412] dark:hover:border-[#EA580C] text-stone-900 dark:text-stone-100 text-sm font-medium transition-colors whitespace-nowrap';

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowManualGuide(true);
  };

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClass}>
        {isIOS && !isInstallable ? (
          <Share className="w-4 h-4 shrink-0" aria-hidden="true" />
        ) : (
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        )}
        <span>Установить приложение</span>
      </button>

      {showManualGuide &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Установка приложения на устройство"
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-xs"
            onClick={() => setShowManualGuide(false)}
          >
          <div
            className="w-full max-w-md rounded-xl border border-[#E2DACB] dark:border-[#2C2825] bg-[#FBF9F5] dark:bg-[#171513] p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-[#F0EBE1]">
                Установка приложения
              </h2>
              <button
                type="button"
                onClick={() => setShowManualGuide(false)}
                aria-label="Закрыть инструкцию"
                className="inline-flex items-center justify-center w-9 h-9 rounded-md text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white hover:bg-[#F3EFE6] dark:hover:bg-[#24211E]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2 text-sm text-stone-700 dark:text-stone-300 list-decimal pl-5 leading-relaxed">
                <li>
                  Нажмите кнопку <strong>Поделиться</strong> на панели Safari.
                </li>
                <li>
                  Пролистайте меню вниз и выберите{' '}
                  <strong>На экран «Домой»</strong>.
                </li>
                <li>Нажмите «Добавить» — кодекс появится как отдельное приложение.</li>
              </ol>
            ) : (
              <div className="space-y-2 text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                <p>
                  Если браузер не показал системное окно установки автоматически:
                </p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>На компьютере (Chrome / Edge):</strong> нажмите на
                    значок установки в правой части адресной строки или
                    откройте меню браузера → «Установить приложение».
                  </li>
                  <li>
                    <strong>На Android:</strong> откройте меню браузера (три
                    точки) → «Установить приложение» или «Добавить на главный
                    экран».
                  </li>
                </ul>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowManualGuide(false)}
              className="w-full py-2.5 rounded-lg bg-[#9A3412] hover:bg-[#7C2D12] dark:bg-[#C2410C] dark:hover:bg-[#9A3412] text-white text-sm font-medium transition-colors"
            >
              Понятно
            </button>
          </div>
        </div>,
          document.body,
        )}
    </>
  );
}
