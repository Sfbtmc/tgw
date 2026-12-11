import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearAllLocalData,
  filterCatalogItems,
  formatDiscordSummary,
  pushHistoryItem,
  toggleBookmarkItem,
} from './bookmarks.ts';
import type { CatalogItem } from '../types/wiki.ts';

test('toggleBookmarkItem adds and removes entries cleanly', () => {
  const first = toggleBookmarkItem([], 'Бард', 'Классы', 1000);
  assert.equal(first.length, 1);
  assert.equal(first[0].title, 'Бард');

  const second = toggleBookmarkItem(first, 'Аарококры', 'Расы', 2000);
  assert.equal(second.length, 2);
  assert.equal(second[0].title, 'Аарококры');

  const removed = toggleBookmarkItem(second, 'Бард', 'Классы', 3000);
  assert.equal(removed.length, 1);
  assert.equal(removed[0].title, 'Аарококры');
});

test('pushHistoryItem deduplicates and caps recent pages', () => {
  let list = pushHistoryItem([], 'Расы', 100);
  list = pushHistoryItem(list, 'Классы', 200);
  list = pushHistoryItem(list, 'Расы', 300);
  assert.deepEqual(
    list.map((i) => i.title),
    ['Расы', 'Классы'],
  );
});

test('filterCatalogItems filters missing items, race tags, and queries', () => {
  const items: CatalogItem[] = [
    {
      title: 'Аарококры',
      targetPage: 'Аарококры',
      exists: true,
      section: 'Расы',
      meta: '',
      tag: 'playable',
    },
    {
      title: 'Архонты',
      targetPage: 'Архонты',
      exists: true,
      section: 'Расы',
      meta: '',
      tag: 'non_playable',
    },
    {
      title: 'Пустая запись',
      targetPage: null,
      exists: false,
      section: 'Расы',
      meta: '',
      tag: 'wip',
    },
  ];

  const onlyPlayable = filterCatalogItems(items, {
    query: '',
    hideMissing: true,
    tagFilter: 'playable',
  });
  assert.equal(onlyPlayable.length, 1);
  assert.equal(onlyPlayable[0].title, 'Аарококры');

  const queryMatch = filterCatalogItems(items, {
    query: 'архон',
    hideMissing: true,
    tagFilter: 'all',
  });
  assert.equal(queryMatch.length, 1);
  assert.equal(queryMatch[0].title, 'Архонты');
});

test('formatDiscordSummary formats attributes and share url cleanly', () => {
  const summary = formatDiscordSummary(
    {
      title: 'Аарококры',
      attributes: [
        { label: 'Продолжительность жизни', valueHtml: 'До 300 лет', valueText: 'До 300 лет' },
      ],
      excerpt: 'Птицеподобная раса.',
    },
    'https://example.com/?page=%D0%90%D0%B0%D1%80%D0%BE%D0%BA%D0%BE%D0%BA%D1%80%D1%8B',
  );
  assert.ok(summary.includes('**Аарококры**'));
  assert.ok(summary.includes('• **Продолжительность жизни:** До 300 лет'));
  assert.ok(summary.includes('Ссылка: https://example.com/'));
});

test('clearAllLocalData removes bookmarks, history, and settings keys', async () => {
  const removed: string[] = [];
  await clearAllLocalData({
    removeItem: (key) => {
      removed.push(key);
    },
  });
  assert.deepEqual(removed, [
    'tgw_codex_bookmarks_v1',
    'tgw_codex_history_v1',
    'tgw_codex_settings_v1',
  ]);
});
