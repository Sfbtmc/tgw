import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildImageProxyUrl,
  parseWikiTitleFromHref,
  sanitizeAndStructureArticle,
} from './wikiParser.ts';

test('parseWikiTitleFromHref decodes internal wiki links and ignores files/specials', () => {
  assert.equal(
    parseWikiTitleFromHref('/ru/wiki/%D0%90%D1%81%D1%81%D0%B0%D1%81%D1%81%D0%B8%D0%BD_(%D0%BE%D0%B1%D1%8B%D1%87%D0%BD%D1%8B%D0%B9)'),
    'Ассассин (обычный)',
  );
  assert.equal(
    parseWikiTitleFromHref('https://tgw.fandom.com/ru/wiki/%D0%A0%D0%B0%D1%81%D1%8B#Описание'),
    'Расы',
  );
  assert.equal(parseWikiTitleFromHref('/ru/wiki/%D0%A4%D0%B0%D0%B9%D0%BB:Map2.jpg'), null);
  assert.equal(parseWikiTitleFromHref('#anchor'), null);
});

test('buildImageProxyUrl proxies wikia CDN urls and drops data URI placeholders', () => {
  assert.equal(
    buildImageProxyUrl('data:image/gif;base64,R0lGODlhAQABAIABAAAAAP///yH5BAEAAAEALAAAAAABAAEAQAICTAEAOw=='),
    '',
  );
  const proxied = buildImageProxyUrl('https://static.wikia.nocookie.net/tgw/images/4/46/Rival-party.jpg');
  assert.equal(
    proxied,
    '/api/wiki/image?url=https%3A%2F%2Fstatic.wikia.nocookie.net%2Ftgw%2Fimages%2F4%2F46%2FRival-party.jpg',
  );
});

test('sanitizeAndStructureArticle extracts attributes, removes edit sections, and converts redlinks', () => {
  const sampleHtml = `
    <div class="mw-parser-output">
      <h2><span class="mw-headline" id="История">История</span><span class="mw-editsection">[править]</span></h2>
      <p><b>Продолжительность жизни:</b> До 300 лет.</p>
      <p><b>Среда обитания:</b> Горы и небесные острова.</p>
      <p>Аарококры изучают <a href="/ru/wiki/%D0%92%D0%BE%D0%B7%D0%B4%D1%83%D1%85">Воздух</a> и <span class="new">Небесный язык</span>.</p>
      <figure><img data-src="https://static.wikia.nocookie.net/tgw/images/c/c7/bird.jpg" src="data:image/gif;base64,123" alt="Птица" /><figcaption><a class="info-icon"><svg></svg></a></figcaption></figure>
    </div>
  `;

  const parsed = sanitizeAndStructureArticle(sampleHtml, 'Аарококры');
  assert.equal(parsed.isCatalog, false);
  assert.equal(parsed.attributes.length, 2);
  assert.equal(parsed.attributes[0].label, 'Продолжительность жизни');
  assert.equal(parsed.attributes[1].label, 'Среда обитания');
  assert.equal(parsed.toc.length, 1);
  assert.equal(parsed.toc[0].text, 'История');
  assert.equal(parsed.images.length, 1);
  assert.ok(parsed.images[0].src.startsWith('/api/wiki/image?url='));
  assert.ok(!parsed.html.includes('mw-editsection'));
  assert.ok(parsed.html.includes('data-wiki-page="Воздух"'));
  assert.ok(parsed.html.includes('data-wiki-missing="true"'));
});

test('sanitizeAndStructureArticle detects catalog pages and race tags', () => {
  const catalogHtml = `
    <div class="mw-parser-output">
      <h2>Игровые и прочие</h2>
      <ul>
        <li><a href="/ru/wiki/%D0%90%D0%B0%D1%80%D0%BE%D0%BA%D0%BE%D0%BA%D1%80%D1%8B">Аарококры</a> (и)</li>
        <li><a href="/ru/wiki/%D0%90%D1%80%D1%85%D0%BE%D0%BD%D1%82%D1%8B">Архонты</a> (н)</li>
        <li><span class="new">Неизвестный род</span> (wip)</li>
        <li><a href="/ru/wiki/%D0%90%D0%B4%D0%B0%D0%BC%D0%B0%D0%BD%D1%82%D1%8B">Адаманты</a> (и)</li>
        <li><a href="/ru/wiki/%D0%90%D0%BB%D0%BB%D1%8B">Аллы</a> (и)</li>
        <li><a href="/ru/wiki/%D0%90%D1%80%D0%B0%D1%82%D1%8B">Араты</a> (и)</li>
        <li><a href="/ru/wiki/%D0%90%D1%80%D0%B0%D1%85%D0%BD%D0%B8%D0%B4%D1%8B">Арахниды</a> (и)</li>
        <li><a href="/ru/wiki/%D0%90%D1%81%D1%81%D1%83%D1%80%D0%B8">Ассури</a> (и)</li>
        <li><a href="/ru/wiki/%D0%90%D1%82%D0%BB%D0%B0%D0%BD%D1%82%D0%B8%D1%81%D1%8B">Атлантисы</a> (и)</li>
        <li><a href="/ru/wiki/%D0%90%D1%8D%D1%80%D0%B0%D1%82%D1%8B">Аэраты</a> (и)</li>
      </ul>
    </div>
  `;

  const parsed = sanitizeAndStructureArticle(catalogHtml, 'Расы');
  assert.equal(parsed.isCatalog, true);
  assert.equal(parsed.catalogItems.length, 10);
  assert.equal(parsed.catalogItems[0].tag, 'playable');
  assert.equal(parsed.catalogItems[0].exists, true);
  assert.equal(parsed.catalogItems[1].tag, 'non_playable');
  assert.equal(parsed.catalogItems[2].tag, 'wip');
  assert.equal(parsed.catalogItems[2].exists, false);
});

test('sanitizeAndStructureArticle strips unsafe embeds, event handlers, and javascript URIs', () => {
  const dirtyHtml = `
    <div class="mw-parser-output">
      <p onclick="alert(1)">Текст с <a href="javascript:alert(2)">плохой ссылкой</a> и <a href="https://tgw.fandom.com/ru/wiki/%D0%A0%D0%B0%D1%81%D1%8B">нормальной</a>.</p>
      <iframe src="https://evil.example/frame"></iframe>
      <img src="https://static.wikia.nocookie.net/tgw/images/4/46/Rival-party.jpg" onerror="fetch('https://evil.example')" alt="Иллюстрация" />
    </div>
  `;

  const parsed = sanitizeAndStructureArticle(dirtyHtml, 'Тест');
  assert.ok(!parsed.html.includes('onclick'));
  assert.ok(!parsed.html.includes('onerror'));
  assert.ok(!parsed.html.includes('<iframe'));
  assert.ok(!parsed.html.includes('javascript:'));
  assert.ok(parsed.html.includes('плохой ссылкой'));
  assert.ok(parsed.html.includes('data-wiki-page="Расы"'));
});
