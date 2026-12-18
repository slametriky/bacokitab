import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');
const distExtDir = path.join(rootDir, 'dist-extension');
const downloadsDir = path.join(rootDir, 'public/downloads');
const zipPath = path.join(downloadsDir, 'bacokitab-extension.zip');
const versionJsonPath = path.join(rootDir, 'public/extension-version.json');

// 1. Build extension terlebih dahulu
execSync('npm run build:extension', { cwd: rootDir, stdio: 'inherit' });

// 2. Baca versi dari manifest hasil build
const manifest = JSON.parse(
  fs.readFileSync(path.join(distExtDir, 'manifest.json'), 'utf8')
);
const version = manifest.version || '1.0.0';

// 3. Kemas isi dist-extension/ menjadi public/downloads/bacokitab-extension.zip
fs.mkdirSync(downloadsDir, { recursive: true });
if (fs.existsSync(zipPath)) {
  fs.unlinkSync(zipPath);
}

execSync(`zip -r -q "${zipPath}" .`, { cwd: distExtDir, stdio: 'inherit' });

// 4. Tulis metadata versi untuk pengecekan update otomatis di ekstensi & halaman download
const versionMeta = {
  version,
  downloadUrl: 'https://bacokitab.web.id/downloads/bacokitab-extension.zip',
  guideUrl: 'https://bacokitab.web.id/ekstensi',
  notes: "Versi 1.0.0: Analisa I'rab & Detail Kata, Riwayat, Ikon Seleksi Teks Mengambang, dan Screenshot OCR PDF.",
  updatedAt: new Date().toISOString(),
};

fs.writeFileSync(versionJsonPath, JSON.stringify(versionMeta, null, 2) + '\n', 'utf8');

const sizeKb = (fs.statSync(zipPath).size / 1024).toFixed(1);
console.log(`\n✓ Paket ekstensi v${version} siap: public/downloads/bacokitab-extension.zip (${sizeKb} KB)`);
console.log(`✓ Metadata versi diperbarui: public/extension-version.json`);
