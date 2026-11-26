// verify-seo.mjs - SEO verification for DFW Rapid Water Heater Pros
// Adapted for Hermes Agent workspace

import { readFileSync, readdirSync, readFileSync as readFile, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, extname, normalize } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

const DIST = join(__dirname, '..', 'dist');
const SITE_JSON = join(__dirname, '..', 'src', 'data', 'site.json');
const SITE_MAP_CSV = join(__dirname, '..', '..', 'site-map.csv');

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf-8'));
}

function readCsv(path) {
  const content = readFileSync(path, 'utf-8');
  const lines = content.trim().split('\n');
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim().replace(/^"|"$/g, ''));
    const row = {};
    headers.forEach((h, idx) => row[h] = values[idx] || '');
    rows.push(row);
  }
  return rows;
}

function writeFile(path, content) {
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, content);
}

function getFiles(dir, ext = '') {
  const results = [];
  const entries = readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...getFiles(fullPath, ext));
    } else if (entry.isFile() && (ext === '' || extname(entry.name).toLowerCase() === ext)) {
      results.push(fullPath);
    }
  }
  return results;
}

function parseHtml(html) {
  // Find canonical link
  const canonicalMatch = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["'][^>]*>/i);
  const canonical = canonicalMatch ? canonicalMatch[1] : null;
  
  // Find JSON-LD blocks
  const schemaBlocks = [];
  const jsonLdRegex = /<script[^>]*type=["'][^"']*application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = jsonLdRegex.exec(html)) !== null) {
    schemaBlocks.push(match[1].trim());
  }
  return { canonical, schemaBlocks };
}

// Command: verify-seo m
async function cmdSitemap() {
  const site = readJson(SITE_JSON);
  const siteMapPath = join(DIST, 'sitemap.xml');
  
  const urls = [];
  // Add homepage
  urls.push({ loc: site.siteUrl, priority: '1.0', changefreq: 'weekly' });
  
  // Read site-map.csv for pages
  const pages = readCsv(SITE_MAP_CSV);
  for (const page of pages) {
    const url = page.url.startsWith('http') ? page.url : site.siteUrl + page.url;
    urls.push({ loc: url, priority: page.priority === 'high' ? '0.9' : '0.8', changefreq: 'weekly' });
  }
  
  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
`;

  for (const u of urls) {
    xml += `  <url>
      <loc>${u.loc}</loc>
      <priority>${u.priority}</priority>
      <changefreq>${u.changefreq}</changefreq>
    </url>
  `;
  }
  xml += `</urlset>
`;
  writeFile(siteMapPath, xml);
  console.log(`[SEO] Sitemap generated: ${siteMapPath}`);
  console.log(`[SEO] ${urls.length} URLs in sitemap`);
}

// Command: verify-seo gates// Command: verify-seo gates
async function cmdGates() {
  const site = readJson(SITE_JSON);
  const siteMap = readCsv(SITE_MAP_CSV);
  
  const results = { A: false, B: false, C: false };
  const errors = [];
  
  // Gate A: Sitemap has URLs for all pages
  try {
    const sitemapPath = join(DIST, 'sitemap.xml');
    if (existsSync(sitemapPath)) {
      const sitemap = readFileSync(sitemapPath, 'utf-8');
      let hasAll = true;
      for (const page of siteMap) {
        const url = page.url.startsWith('http') ? page.url : site.siteUrl + page.url;
        if (!sitemap.includes(url)) {
          hasAll = false;
          errors.push(`Gate A: Missing URL in sitemap: ${url}`);
        }
      }
      results.A = hasAll;
      if (hasAll) console.log('[SEO] Gate A: PASS - All pages in sitemap');
    } else {
      errors.push('[SEO] Gate A: sitemap.xml not found');
    }
  } catch (e) {
    errors.push(`[SEO] Gate A error: ${e.message}`);
  }
  
  // Gate B: Canonical tags on all pages
  try {
    const pages = getFiles(DIST, '.html');
    let allHaveCanonical = true;
    for (const page of pages) {
      const html = readFileSync(page, 'utf-8');
      const { canonical } = parseHtml(html);
      if (!canonical) {
        allHaveCanonical = false;
        errors.push(`Gate B: Missing canonical on ${page}`);
      }
    }
    results.B = allHaveCanonical;
    if (allHaveCanonical) console.log('[SEO] Gate B: PASS - All pages have canonical tags');
  } catch (e) {
    errors.push(`[SEO] Gate B error: ${e.message}`);
  }
  
  // Gate C: Schema.org WebPage for each page
  try {
    let allHaveSchema = true;
    for (const page of siteMap) {
      const slug = page.url.replace(/^\/+/, '').replace(/\//g, '-').replace(/\/$/, '');
      const schemaPath = join(DIST, `schema-org-webpage-${slug}.jsonld`);
      if (!existsSync(schemaPath)) {
        allHaveSchema = false;
        errors.push(`Gate C: Missing schema for ${slug}`);
      }
    }
    results.C = allHaveSchema;
    if (allHaveSchema) console.log('[SEO] Gate C: PASS - All pages have schema');
  } catch (e) {
    errors.push(`[SEO] Gate C error: ${e.message}`);
  }
  
  if (!results.A || !results.B || !results.C) {
    console.log('[SEO] Some gates FAILED:');
    for (const err of errors) console.log(`  - ${err}`);
    process.exit(1);
  } else {
    console.log('[SEO] All gates PASSED');
  }
}

const [cmd] = process.argv.slice(2);
switch (cmd) {
  case 'sitemap':
    cmdSitemap();
    break;
  case 'gates':
    cmdGates();
    break;
  default:
    console.log('Usage: node verify-seo.mjs [sitemap|gates]');
}
