import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Image as ImageIcon, Search, X } from 'lucide-react';
import type { CodexIndexItem } from '../types/codex';
import { searchCodexIndex } from '../services/codexStore';

interface SearchModalProps {
  open: boolean;
  index: CodexIndexItem[];
  quickPages: string[];
  onClose: () => void;
  onSelectPage: (title: string) => void;
}

// Функция для выделения совпадений в тексте
function highlightMatches(text: string, query: string): React.ReactNode[] {
  if (!query.trim()) return [text];
  
  const q = query.trim().toLowerCase();
  const terms = q.split(/\s+/).filter(Boolean);
  
  // Создаем массив для хранения частей текста с выделением
  const parts: React.ReactNode[] = [];
  
  // Для простоты используем регулярные выражения для поиска совпадений
  // Найдем все вхождения слов (с учетом слова-границы)
  const allMatches: { index: number; match: string }[] = [];
  
  terms.forEach(term => {
    if (!term) return;
    
    const regex = new RegExp(`(${term})`, 'gi');
    let match;
    while ((match = regex.exec(text)) !== null) {
      allMatches.push({ index: match.index, match: match[0] });
    }
  });
  
  // Сортируем по позиции
  allMatches.sort((a, b) => a.index - b.index);
  
  // Выделяем совпадения
  let lastIndex = 0;
  
  allMatches.forEach((match, index) => {
    // Добавляем текст до совпадения
    if (lastIndex < match.index) {
      parts.push(text.substring(lastIndex, match.index));
    }
    
    // Добавляем выделенное совпадение
    parts.push(
      <span key={`${index}-${match.index}`} style={{ backgroundColor: 'var(--accent)', color: 'white', fontWeight: 700 }}>
        {match.match}
      </span>
    );
    
    lastIndex = match.index + match.match.length;
  });
  
  // Добавляем оставшийся текст
  if (lastIndex < text.length) {
    parts.push(text.substring(lastIndex));
  }
  
  return parts;
}

export function SearchModal({
  open,
  index,
  quickPages,
  onClose,
  onSelectPage,
}: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const hits = useMemo(() => searchCodexIndex(index, query, 50), [index, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, Math.max(0, hits.length - 1)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && hits[activeIdx]) {
      e.preventDefault();
      onSelectPage(hits[activeIdx].item.title);
      onClose();
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={handleKeyDown}
    >
      <div className="modal-card" role="dialog" aria-label="Поиск по кодексу">
        <div className="modal-header">
          <Search size={18} style={{ color: 'var(--accent)', flexShrink: 0 }} />
          <input
            ref={inputRef}
            className="text-input"
            style={{ border: 'none', padding: '6px 4px', background: 'transparent', outline: 'none' }}
            placeholder="Поиск рас, классов, заклинаний, правил, монстров..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              className="icon-btn"
              onClick={() => setQuery('')}
              aria-label="Очистить"
            >
              <X size={16} />
            </button>
          )}
          <button
            type="button"
            className="chip-btn"
            onClick={onClose}
          >
            Esc
          </button>
        </div>

        <div className="modal-body">
          {!query.trim() ? (
            <div>
              <div className="sidebar-section-label" style={{ paddingLeft: 0 }}>
                Быстрый переход · {index.length.toLocaleString('ru-RU')} статей в оффлайне
              </div>
              <div className="cta-row" style={{ marginTop: 8 }}>
                {quickPages.map((title) => (
                  <button
                    key={title}
                    type="button"
                    className="chip-btn"
                    onClick={() => {
                      onSelectPage(title);
                      onClose();
                    }}
                  >
                    <BookOpen size={14} />
                    {title}
                  </button>
                ))}
              </div>
            </div>
          ) : hits.length === 0 ? (
            <div style={{ padding: '24px 8px', textAlign: 'center', color: 'var(--text-muted)' }}>
              По запросу «{query}» ничего не найдено в локальной базе.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>
                Найдено результатов: {hits.length}
                {hits.length === 50 ? '+' : ''}
              </div>
              {hits.map(({ item }, idx) => (
                <button
                  key={item.title}
                  type="button"
                  className="search-result-btn"
                  style={
                    idx === activeIdx
                      ? { background: 'var(--bg-surface-2)', borderColor: 'var(--accent)' }
                      : undefined
                  }
                  onClick={() => {
                    onSelectPage(item.title);
                    onClose();
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 700, fontSize: 14.5 }}>{highlightMatches(item.title, query)}</span>
                    {item.categoryTitle && (
                      <span className="tag-pill">{item.categoryTitle}</span>
                    )}
                    {item.hasImages && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 3,
                          fontSize: 11.5,
                          color: 'var(--text-muted)',
                        }}
                      >
                        <ImageIcon size={12} /> {item.imageCount}
                      </span>
                    )}
                  </div>
                  {item.excerpt && (
                    <div
                      style={{
                        fontSize: 12.5,
                        color: 'var(--text-secondary)',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {highlightMatches(item.excerpt, query)}
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
