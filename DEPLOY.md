# Деплой и git

## Что класть в git

| Путь | В git | Зачем |
|------|-------|--------|
| `index.html`, `main.js`, `style.css`, `env.js`, `manifest.webmanifest` | ✅ | Игра |
| `assets/`, `video/` | ✅ | Медиа |
| `.env` | ✅ | Настройки при `fetch` по HTTP |
| `scripts/` | ✅ | Сборка флешки / пакета для хостинга |
| `vendor/` | ❌ | Только офлайн; на сервере — CDN |
| `env.local.js` | ❌ | Копия `.env` для `file://`; на сервере не нужен |
| `dist-usb/`, `dist-remote/` | ❌ | Локальные сборки |

## Что **не** заливать на удалённый сервер

| Путь | Почему |
|------|--------|
| `vendor/` | В `index.html` есть запасная загрузка с jsDelivr |
| `env.local.js` | На HTTP достаточно `.env` |
| `scripts/` | Локальные утилиты |
| `dist-usb/`, `dist-remote/` | Артефакты сборки |
| `.git/`, `.gitignore`, `.deployignore`, `DEPLOY.md` | Служебное |
| `.DS_Store` | Мусор macOS |

## Что **нужно** на сервере (минимум)

```
index.html
main.js
style.css
env.js
manifest.webmanifest
.env
assets/
video/
```

## Команды

```bash
# Папка только под хостинг (без лишнего)
./scripts/pack-remote.sh
# → dist-remote/ — залей содержимое на хостинг

# Папка под флешку (офлайн)
./scripts/prepare-usb.sh
# → dist-usb/
```

Иконки вкладки: кладите готовые `favicon.png` / `favicon-32.png` / `icon-192.png`, затем **`node scripts/compress-favicons.cjs`** — только сжатие, без смены картинки. (Сборка из master: `node scripts/build-favicon.cjs`.)

**Быстрая первая загрузка:** `node scripts/optimize-media.cjs` — `assets/map4.webp` и `video/*.mp4` (в `.env` уже `MAP_IMAGE_PATH=assets/map4.webp`, `VIDEO_SPLASH_USE_MP4=true`). По умолчанию видео кодируется в **1080p** (~5 MB, близко к `.mov`). Мелкий файл, но заметно хуже картинка: `LAMPIK_VIDEO_QUALITY=wifi node scripts/optimize-media.cjs`. Компромисс: `720` (~2.5 MB).

После изменения `.env` на флешке: заново `./scripts/prepare-usb.sh`.  
Для сайта: обнови `.env` на сервере (или пересобери `dist-remote` и залей).

## Двойной клик по `index.html` (file://)

Phaser не грузит карту через свой Loader — в `main.js` PNG подгружаются через `Image()` до старта сцены. Нужны:

- **`env.local.js`** (в корне рядом с `index.html`), иначе настройки не прочитаются: `node scripts/generate-env-local.js`
- папки **`assets/`**, **`video/`**, **`vendor/`** (проще собрать `./scripts/prepare-usb.sh` → `dist-usb/`)
- открывать **корневой** `index.html` проекта, не копировать один файл