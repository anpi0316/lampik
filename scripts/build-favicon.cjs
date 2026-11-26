#!/usr/bin/env node
/**
 * Квадратные иконки из исходника (любые пропорции, без растягивания).
 * Исходник: assets/favicon-master.png (если нет — создаётся из высокого favicon.png).
 * Результат: favicon.png (192×192), favicon-32.png, icon-192.png
 *
 * node scripts/build-favicon.cjs
 */
const sharp = require(require('path').join(__dirname, '.deps/node_modules/sharp'));
const { join } = require('path');
const { existsSync, copyFileSync } = require('fs');

const root = join(__dirname, '..');
const masterPath = join(root, 'assets/favicon-master.png');
const outMain = join(root, 'assets/favicon.png');
const out32 = join(root, 'assets/favicon-32.png');
const out192 = join(root, 'assets/icon-192.png');

const BG = { r: 26, g: 26, b: 46, alpha: 1 }; /* #1a1a2e */

async function ensureMaster() {
  if (existsSync(masterPath)) {
    return masterPath;
  }
  if (!existsSync(outMain)) {
    throw new Error('Нет assets/favicon-master.png и assets/favicon.png');
  }
  const meta = await sharp(outMain).metadata();
  if (meta.width && meta.height && meta.height > meta.width * 1.02) {
    copyFileSync(outMain, masterPath);
    console.log('Сохранён assets/favicon-master.png — редактируйте его (можно вертикальный).');
    return masterPath;
  }
  return outMain;
}

async function renderSquare(src, size) {
  const pad = Math.max(2, Math.round(size * 0.08));
  const inner = size - pad * 2;

  const figure = await sharp(src)
    .resize({
      width: inner,
      height: inner,
      fit: 'contain',
      background: BG,
    })
    .png()
    .toBuffer();

  const { width: w, height: h } = await sharp(figure).metadata();
  const left = Math.round((size - w) / 2);
  const top = Math.round((size - h) / 2);

  return sharp({
    create: { width: size, height: size, channels: 4, background: BG },
  })
    .composite([{ input: figure, left, top }])
    .png({ compressionLevel: 9, palette: size <= 48 })
    .toBuffer();
}

async function main() {
  const src = await ensureMaster();
  const fav32 = await renderSquare(src, 32);
  const fav192 = await renderSquare(src, 192);

  await sharp(fav32).toFile(out32);
  await sharp(fav192).toFile(outMain);
  await sharp(fav192).toFile(out192);

  console.log('OK: favicon.png 192×192, favicon-32.png 32×32, icon-192.png');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});