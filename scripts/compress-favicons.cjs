#!/usr/bin/env node
/**
 * Сжимает готовые иконки (тот же размер в пикселях), только меньше байт на диске.
 * node scripts/compress-favicons.cjs [файл ...]
 */
const sharp = require(require('path').join(__dirname, '.deps/node_modules/sharp'));
const { join } = require('path');
const { existsSync, statSync, renameSync, unlinkSync } = require('fs');

const root = join(__dirname, '..');
const defaultFiles = [
  'assets/favicon.png',
  'assets/favicon-32.png',
  'assets/icon-192.png',
  'assets/favicon-master.png',
];

async function compressFile(relPath) {
  const filePath = join(root, relPath);
  if (!existsSync(filePath)) {
    console.log(`skip (нет): ${relPath}`);
    return;
  }
  const before = statSync(filePath).size;
  const meta = await sharp(filePath).metadata();
  const pixels = (meta.width || 0) * (meta.height || 0);
  const usePalette = pixels <= 192 * 192 * 4 || relPath.includes('favicon-32');

  const tmp = `${filePath}.compress-tmp`;
  let pipeline = sharp(filePath).png({
    compressionLevel: 9,
    effort: 10,
    palette: usePalette,
    quality: usePalette ? 82 : undefined,
    colours: usePalette ? 128 : undefined,
  });

  if (!usePalette) {
    pipeline = sharp(filePath).png({ compressionLevel: 9, effort: 10 });
  }

  await pipeline.toFile(tmp);
  const after = statSync(tmp).size;
  if (after >= before) {
    unlinkSync(tmp);
    console.log(`${relPath}: ${before} B — уже ок, не перезаписываем`);
    return;
  }
  renameSync(tmp, filePath);
  console.log(`${relPath}: ${before} → ${after} B (${meta.width}×${meta.height})`);
}

async function main() {
  const args = process.argv.slice(2);
  const files = args.length ? args : defaultFiles;
  for (const f of files) {
    await compressFile(f);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});