import { fetch } from 'node:fetch';           // Node.js 18+ punya fetch global, jika tidak gunakan node-fetch
import * as cheerio from 'cheerio';
import { URL } from 'url';
import fs from 'fs/promises';

/**
 * Menggabungkan URL relatif ke base URL
 */
function resolveUrl(base, relative) {
  try {
    return new URL(relative, base).href;
  } catch {
    return null;
  }
}

/**
 * Mendapatkan konten dari suatu URL dengan timeout 10 detik
 */
async function fetchContent(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const contentType = res.headers.get('content-type') || '';
    const isText = contentType.includes('text/') || 
                   contentType.includes('javascript') || 
                   contentType.includes('css');
    if (isText) {
      return await res.text();
    } else {
      // untuk binary (gambar dll) kita kembalikan buffer atau skip
      return null;
    }
  } catch (err) {
    console.error(`Gagal fetch ${url}:`, err.message);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Ekstrak semua CSS (internal & eksternal) dari HTML
 */
async function extractCss($, baseUrl) {
  const cssList = [];

  // 1. CSS internal (tag style)
  $('style').each((i, el) => {
    const code = $(el).html();
    if (code && code.trim()) {
      cssList.push({ type: 'inline', content: code });
    }
  });

  // 2. CSS eksternal (tag link rel="stylesheet")
  const linkPromises = $('link[rel="stylesheet"]').map(async (i, el) => {
    let href = $(el).attr('href');
    if (!href) return;
    const absoluteUrl = resolveUrl(baseUrl, href);
    if (absoluteUrl) {
      const content = await fetchContent(absoluteUrl);
      if (content) {
        cssList.push({ type: 'external', url: absoluteUrl, content });
      }
    }
  }).get();

  await Promise.all(linkPromises);
  return cssList;
}

/**
 * Ekstrak semua JavaScript (internal & eksternal) dari HTML
 */
async function extractJs($, baseUrl) {
  const jsList = [];

  // 1. JS internal (tag script tanpa src)
  $('script:not([src])').each((i, el) => {
    const code = $(el).html();
    if (code && code.trim()) {
      jsList.push({ type: 'inline', content: code });
    }
  });

  // 2. JS eksternal (tag script dengan src)
  const scriptPromises = $('script[src]').map(async (i, el) => {
    let src = $(el).attr('src');
    if (!src) return;
    const absoluteUrl = resolveUrl(baseUrl, src);
    if (absoluteUrl) {
      const content = await fetchContent(absoluteUrl);
      if (content) {
        jsList.push({ type: 'external', url: absoluteUrl, content });
      }
    }
  }).get();

  await Promise.all(scriptPromises);
  return jsList;
}

/**
 * Fungsi utama: ambil semua kode dari sebuah website
 */
export async function scrapeWebsite(targetUrl) {
  console.log(`📡 Mengambil HTML dari ${targetUrl} ...`);
  const html = await fetchContent(targetUrl);
  if (!html) {
    throw new Error('Gagal mengambil HTML utama');
  }

  const $ = cheerio.load(html);
  const baseUrl = targetUrl; // bisa diperbaiki dengan tag <base> jika ada

  console.log('🎨 Mengekstrak CSS ...');
  const css = await extractCss($, baseUrl);

  console.log('📜 Mengekstrak JavaScript ...');
  const js = await extractJs($, baseUrl);

  return {
    url: targetUrl,
    html,
    css,
    js,
    // kamu bisa tambahkan gambar/font dll jika perlu
  };
}

// Contoh eksekusi langsung (jika file dijalankan sebagai script utama)
if (import.meta.url === `file://${process.argv[1]}`) {
  const target = process.argv[2] || 'https://example.com';
  scrapeWebsite(target)
    .then(async (result) => {
      console.log('\n✅ Selesai!');
      console.log(`HTML: ${result.html.length} karakter`);
      console.log(`CSS : ${result.css.length} resource`);
      console.log(`JS  : ${result.js.length} resource`);

      // Simpan ke file (opsional)
      await fs.mkdir('scraped', { recursive: true });
      await fs.writeFile('scraped/index.html', result.html);
      await fs.writeFile('scraped/css.json', JSON.stringify(result.css, null, 2));
      await fs.writeFile('scraped/js.json', JSON.stringify(result.js, null, 2));
      console.log('📁 File tersimpan di folder "scraped"');
    })
    .catch(err => console.error('❌ Error:', err.message));
}
