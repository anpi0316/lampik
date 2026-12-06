#!/usr/bin/env node
/**
 * Сжимает карту (WebP) и при наличии macOS avconvert / ffmpeg — заставки в MP4.
 *
 * Качество видео: LAMPIK_VIDEO_QUALITY=wifi|720|1080|best (по умолчанию 1080).
 *   1080 — ~5 MB, близко к исходному .mov; wifi — ~0.5 MB, заметно хуже по картинке.
 *
 * Запуск из корня: node scripts/optimize-media.cjs
 */
const { execSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DEPS = path.join(__dirname, '.deps');

const VIDEO_QUALITY = (process.env.LAMPIK_VIDEO_QUALITY || '1080').toLowerCase();

const AVCONVERT_PRESETS = {
  wifi: 'PresetAppleM4VWiFi',
  '720': 'PresetAppleM4V720pHD',
  1080: 'PresetAppleM4V1080pHD',
  best: 'PresetHighestQuality',
};

const FFMPEG_CRF = {
  wifi: 28,
  '720': 23,
  1080: 20,
  best: 18,
};

function runSharpWebp() {
  const sharpPath = path.join(DEPS, 'node_modules', 'sharp');
  if (!fs.existsSync(sharpPath)) {
    console.error('Нет sharp. Выполните: cd scripts/.deps && npm install');
    process.exit(1);
  }
  // eslint-disable-next-line import/no-dynamic-require, global-require
  const sharp = require(sharpPath);
  const src = path.join(ROOT, 'assets', 'map4.png');
  const out = path.join(ROOT, 'assets', 'map4.webp');
  if (!fs.existsSync(src)) {
    console.warn('Пропуск WebP: нет', src);
    return;
  }
  const webpQ = Number(process.env.LAMPIK_MAP_WEBP_QUALITY) || 86;
  return sharp(src)
    .webp({ quality: webpQ, effort: 6 })
    .toFile(out)
    .then((info) => {
      const kb = Math.round(info.size / 1024);
      console.log(`Карта WebP (q=${webpQ}): ${out} (${kb} KB)`);
    });
}

function which(cmd) {
  try {
    execSync(`command -v ${cmd}`, { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

/**
 * @param {string} name — StartLampik | FinishLampik
 */
function convertSplash(name) {
  const mov = path.join(ROOT, 'video', `${name}.mov`);
  const mp4 = path.join(ROOT, 'video', `${name}.mp4`);
  if (!fs.existsSync(mov)) {
    console.warn('Пропуск видео: нет', mov);
    return;
  }

  const avPreset = AVCONVERT_PRESETS[VIDEO_QUALITY] || AVCONVERT_PRESETS['1080'];
  const crf = FFMPEG_CRF[VIDEO_QUALITY] ?? FFMPEG_CRF['1080'];
  console.log(`Видео ${name}: качество=${VIDEO_QUALITY}`);

  if (which('ffmpeg')) {
    spawnSync(
      'ffmpeg',
      [
        '-y',
        '-i',
        mov,
        '-c:v',
        'libx264',
        '-preset',
        'medium',
        '-crf',
        String(crf),
        '-movflags',
        '+faststart',
        '-pix_fmt',
        'yuv420p',
        '-an',
        mp4,
      ],
      { stdio: 'inherit' }
    );
  } else if (fs.existsSync('/usr/bin/avconvert')) {
    const tmp = path.join(ROOT, 'video', `_${name}.m4v`);
    spawnSync(
      '/usr/bin/avconvert',
      ['--source', mov, '--output', tmp, '--preset', avPreset],
      { stdio: 'inherit' }
    );
    if (fs.existsSync(tmp)) {
      fs.renameSync(tmp, mp4);
    }
  } else {
    console.warn(
      `Пропуск ${name}.mp4: установите ffmpeg (brew install ffmpeg) или запустите на macOS`
    );
    return;
  }

  if (fs.existsSync(mp4)) {
    const kb = Math.round(fs.statSync(mp4).size / 1024);
    console.log(`  → ${mp4} (${kb} KB)`);
  }
}

async function main() {
  if (!AVCONVERT_PRESETS[VIDEO_QUALITY] && !FFMPEG_CRF[VIDEO_QUALITY]) {
    console.warn(
      `Неизвестное LAMPIK_VIDEO_QUALITY=${VIDEO_QUALITY}, используем 1080 (wifi|720|1080|best)`
    );
  }
  await runSharpWebp();
  convertSplash('StartLampik');
  convertSplash('FinishLampik');
  console.log('');
  console.log(
    'На сервере: MAP_IMAGE_PATH=assets/map4.webp, VIDEO_SPLASH_USE_MP4=true (см. .env)'
  );
  if (VIDEO_QUALITY === 'wifi') {
    console.log('Совет: для заставки на весь экран лучше LAMPIK_VIDEO_QUALITY=1080');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});