# The Great Way — Кроссплатформенный оффлайн-кодекс

Автономное кроссплатформенное приложение (Web/PWA, Desktop через Electron, Mobile через Capacitor) на основе материалов [the-great-way.ai.studio](https://the-great-way.ai.studio/) и вики [tgw.fandom.com](https://tgw.fandom.com/ru/wiki/The_Great_Way_%D0%B2%D0%B8%D0%BA%D0%B8:Great_Way).

## Возможности
- **Полный оффлайн-режим:** все статьи вики, «Путеводитель новичка», «Справочник редакции» и карта мира (`world-map.jpg`) упакованы в локальную базу (IndexedDB + Service Worker) и доступны без интернета.
- **Адаптивный интерфейс:** боковой навигатор и быстрый поиск (`⌘K` / `Ctrl+K`) на ПК, нижняя панель вкладок, выдвижное меню и свайп «Назад» на телефонах и планшетах.
- **Интерактивная карта мира:** панорамирование, зум, фильтрация меток по 6 категориям и поиск по 33 локациям.
- **Закладки, история, темы:** светлая тема «Пергамент», тёмная «Фолиант», переключатель размера шрифта, загрузка иллюстраций в оффлайн-кэш.

## Команды

### Разработка и PWA (веб для всех ОС)
```bash
npm run dev       # локальный сервер разработки
npm run build     # сборка production-версии в dist/
npm run preview   # предпросмотр собранного PWA
```

### Обновление локальной оффлайн-базы
```bash
npm run sync:codex
```

### Desktop (macOS / Windows / Linux через Electron)
```bash
npm run build
npx electron .
# Сборка установщиков (.dmg, .exe, .AppImage):
npm run electron:build
```

### Mobile (iOS / Android через Capacitor)
Предварительно установите Xcode (для iOS) и/или Android Studio (для Android):
```bash
npx cap add ios
npx cap add android
npm run cap:sync
npm run cap:ios      # открыть в Xcode
npm run cap:android  # открыть в Android Studio
```
