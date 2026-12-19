# SKYFORGE 2.0

Бесплатный 3D-симулятор и лётная школа БПЛА на русском языке. Основа проекта — Vanilla JavaScript, Classic Three.js и Vite для локальной разработки и статической сборки.

## Запуск

```bash
npm ci
npm run dev
```

Production-сборка и локальный preview:

```bash
npm run build
npm run preview
```

## Возможности

- Интерактивные 3D-локации, модель дрона и живая телеметрия.
- Управление с клавиатуры, джойстик и сенсорные кнопки.
- 200 учебных заданий, квизы, теория, достижения и свободные полёты.
- Модели полёта, ветер, столкновения, повреждения и аварийные режимы.
- Сохранение прогресса в `localStorage` и адаптивный интерфейс.
- Локальные шрифты, изображения и библиотека Three.js — без внешнего CDN для запуска.

Симулятор использует учебную модель, а не модель конкретного реального БПЛА. Он не заменяет официальную лётную подготовку или правила воздушного пространства.

## Структура production-сайта

- `index.html` — entrypoint SKYFORGE и интерфейс.
- `public/app/` — Classic-скрипты физики, сцены, кампании и интерфейса.
- `public/assets/`, `public/images/`, `public/three.min.js` — локальные ресурсы.
- `dist/` — готовая статическая сборка; её и публикует GitHub Pages.

Файлы в `src/` относятся к отдельной Vite/Three.js-реализации и не загружаются текущим `index.html`.

## Публикация на GitHub Pages

Для legacy Pages достаточно выбрать ветку и папку `/` (root) в настройках **Deploy from a branch**. Исходный `index.html` использует Relative URL к `public/`, поэтому сайт можно открыть напрямую без отдельной генерации.

Для production-сборки выполните `npm run build`. Vite-плагин в `vite.config.js` преобразует URL `./public/...` в URL `./...` в `dist/`, а файлы из `public/` копируются в корень сборки. Root `.nojekyll` отключает лишнюю Jekyll-обработку.

## Windows desktop

`desktop/` содержит portable Electron-оболочку для Windows x64. Она открывает локальную production-сборку без веб-сервера и внешнего CDN; ссылки на APK и Windows-версию открываются в системном браузере.

```bash
npm ci
npm run build
npx electron-builder --config electron-builder.yml --win portable --x64
```

Готовый файл: `release/SKYFORGE-1.0-win.exe`. Workflow `.github/workflows/windows-desktop.yml` собирает его на `windows-latest`, проверяет PE-заголовок и SHA-256, загружает artifact и при ручном запуске публикует файл как asset GitHub Release `SKYFORGE-1.0-win`. Публичная ссылка: `https://github.com/urbantigran-create/droneproject/releases/download/SKYFORGE-1.0-win/SKYFORGE-1.0-win.exe`.
