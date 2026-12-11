import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getGuidebookArticle,
  getGuidebookGroup,
  searchGuidebook,
} from './guidebookService.ts';

test('getGuidebookGroup exposes all 8 chapters cleanly', () => {
  const group = getGuidebookGroup();
  assert.equal(group.id, 'guidebook');
  assert.equal(group.items.length, 8);
  assert.equal(group.items[0].pageTitle, 'Путеводитель: Введение в мир');
});

test('getGuidebookArticle returns formatted chapter HTML and Drive source URL', () => {
  const article = getGuidebookArticle('Путеводитель: Основные механики');
  assert.ok(article);
  assert.equal(article.exists, true);
  assert.equal(article.isGuidebook, true);
  assert.ok(article.sourceUrl.includes('1u2xFbzNcMZINk9opy8JByxjrDTSFNJg-'));
  assert.ok(article.html.includes('Передвижение'));
  assert.ok(article.toc.length >= 8);
});

test('searchGuidebook finds chapters matching mechanics or item queries', () => {
  const results = searchGuidebook('ведьмак');
  assert.ok(results.length >= 1);
  assert.ok(results.some((r) => r.title.includes('Особенные классы')));
});
