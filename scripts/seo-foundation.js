// seo-foundation.js - Sets up canonical tags, sitemap, and schema
// Adapted for Hermes Agent workspace

import { readFileSync, readdirSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

const DIST = join(__dirname, '..', 'dist');
const SITE_JSON = join(__dirname, '..', 'src', 'data', 'site.json');
const SITE_MAP_CSV = 'D:/Programs/hermes/profiles/water-heater-repair/sites/water-heater-repair/site-map.csv';
const CLIENT_MD = join(__dirname, '..', '..', 'business', 'client.md');

// Parse client.md for business info
function parseClientMd(path) {
  const content = readFileSync(path, 'utf-8');
  const info = {};
  const lines = content.split('\n');
  let currentSection = null;
  for (const line of lines) {
    if (line.startsWith('## ')) {
      currentSection = line.replace('## ', '').toLowerCase().replace(/\s+/g, '-');
    } else if (line.startsWith('- ') && currentSection) {
      const [key, ...rest] = line.replace('- ', '').split(': ');
      info[currentSection] = info[currentSection] || {};
      const keyName = key.includes('(') ? key.split('(')[0].trim() : key.trim();
      info[currentSection][keyName] = rest.join(': ').trim();
    }
  }
  return info;
}

// Parse client.md for business info


// Parse CSV (site-map.csv)
function parseCsv(content) {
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

// Generate sitemap.xml// Generate sitemap.xml
function generateSitemap() {
  const site = JSON.parse(readFileSync(SITE_JSON, 'utf-8'));
  const csvContent = readFileSync(SITE_MAP_CSV, 'utf-8');
  const siteMap = parseCsv(csvContent);
  
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
  
  // Homepage
  xml += `  <url>\n`;
  xml += `    <loc>${site.siteUrl}</loc>\n`;
  xml += `    <priority>1.0</priority>\n`;
  xml += `    <changefreq>weekly</changefreq>\n`;
  xml += `  </url>\n`;
  
  // Service pages
  for (const page of siteMap) {
    const url = page.url.startsWith('http') ? page.url : site.siteUrl + page.url;
    xml += `  <url>\n`;
    xml += `    <loc>${url}</loc>\n`;
    xml += `    <priority>${page.priority === 'high' ? '0.9' : '0.8'}</priority>\n`;
    xml += `    <changefreq>weekly</changefreq>\n`;
    xml += `  </url>\n`;
  }
  
  xml += '</urlset>\n';
  
  const sitemapPath = join(DIST, 'sitemap.xml');
  writeFileSync(sitemapPath, xml);
  console.log('[SEO] Sitemap generated: ' + sitemapPath);
  return xml;
}

// Add canonical tags to all HTML pages
function addCanonicalTags() {
  const htmlFiles = getHtmlFiles(DIST);
  let count = 0;
  
  for (const file of htmlFiles) {
    let html = readFileSync(file, 'utf-8');
    const site = JSON.parse(readFileSync(SITE_JSON, 'utf-8'));
    
    // Skip index.html (it's the homepage, no canonical needed for it)
    const relativePath = file.replace(DIST, '').replace(/^\//, '');
    if (relativePath === 'index.html') continue;
    
    // Find existing canonical
    const existingCanonical = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["'][^>]*>/i);
    if (existingCanonical) {
      console.log('[SEO] Canonical found on ' + relativePath);
      continue;
    }
    
    // Inject canonical tag
    const canonicalHref = site.siteUrl + relativePath;
    const canonicalTag = `<link rel="canonical" href="${canonicalHref}">`;
    
    // Insert before </head> if exists, otherwise after <html>
    if (html.includes('</head>')) {
      html = html.replace('</head>', canonicalTag + '\n</head>');
    } else {
      html = html.replace('<html>', `<html>\n${canonicalTag}`);
    }
    
    writeFileSync(file, html);
    count++;
    console.log('[SEO] Canonical added to ' + relativePath);
  }
  
  console.log('[SEO] Canonical tags added: ' + count);
}

// Get all HTML files in dist
function getHtmlFiles(dir, base = '') {
  const results = [];
  const entries = readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    const relPath = join(base, entry.name);
    if (entry.isDirectory()) {
      results.push(...getHtmlFiles(fullPath, relPath));
    } else if (entry.isFile() && extname(entry.name) === '.html') {
      results.push(fullPath);
    }
  }
  return results;
}

// Add schema.org Organization
function addOrganizationSchema() {
  const site = JSON.parse(readFileSync(SITE_JSON, 'utf-8'));
  const client = parseClientMd(CLIENT_MD);
  
  const orgSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: site.siteName,
    url: site.siteUrl,
    logo: `${site.siteUrl}/logo.svg`,
    description: site.siteDescription,
    sameAs: [
      'https://www.google.com/maps/place/DFW+Rapid+Water+Heater+Pros',
      'https://www.yelp.com/biz/dfw-rapid-water-heater-pros-dallas-3',
      'https://www.facebook.com/dfw.rapid.water.heater.pros',
      'https://www.angieslist.com/football/franies/profile/dfw-rapid-water-heater-pros-dallas.html'
    ],
    address: {
      '@type': 'PostalAddress',
      streetAddress: client.address || '2445 Mockingbird Ln, Dallas, TX 75226',
      addressLocality: client.city || 'Dallas',
      addressRegion: client.state || 'TX',
      postalCode: client.zip || '75226',
      addressCountry: client.country || 'US'
    },
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+1-214-555-0100',
      contactType: ' customer service',
      availableMode: ['https://schema.org/VolumeMode', 'https://schema.org/Phone supported']
    },
    foundingDate: client.founded || '1998',
    priceRange: '$$'
  };
  
  const schemaPath = join(DIST, 'schema-org-organization.jsonld');
  writeFileSync(schemaPath, JSON.stringify(orgSchema, null, 2));
  console.log('[SEO] Organization schema generated');
  return orgSchema;
}

// Add schema.org WebPage for each service page
function addWebPageSchemas() {
  const site = JSON.parse(readFileSync(SITE_JSON, 'utf-8'));
  const csvContent = readFileSync(SITE_MAP_CSV, 'utf-8');
  const siteMap = parseCsv(csvContent);
  
  let count = 0;
  for (const page of siteMap) {
    const slug = page.url.replace(/^\/+/, '').replace(/\//g, '-').replace(/\/$/, '');
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      url: page.url.startsWith('http') ? page.url : site.siteUrl + page.url,
      headline: page.h1_suggestion || `${page.service} - DFW Rapid Water Heater Pros`,
      description: page.meta_description || `DFW Rapid Water Heater Pros - ${page.service}`,
      image: `${site.siteUrl}/images/hero/${slug}.webp`,
      author: {
        '@type': 'Organization',
        name: site.siteName
      },
      datePublished: '2024-01-01',
      dateModified: '2024-01-01'
    };
    
    const schemaPath = join(DIST, `schema-org-webpage-${slug}.jsonld`);
    writeFileSync(schemaPath, JSON.stringify(schema, null, 2));
    count++;
  }
  
  console.log('[SEO] WebPage schemas generated: ' + count);
}

// Run SEO foundation
function run() {
  console.log('=== DFW Rapid Water Heater Pros - SEO Foundation ===');
  console.log('');
  
  console.log('[SEO] Step 1/4: Generating sitemap.xml...');
  generateSitemap();
  console.log('');
  
  console.log('[SEO] Step 2/4: Adding canonical tags...');
  addCanonicalTags();
  console.log('');
  
  console.log('[SEO] Step 3/4: Adding Organization schema...');
  addOrganizationSchema();
  console.log('');
  
  console.log('[SEO] Step 4/4: Adding WebPage schemas...');
  addWebPageSchemas();
  console.log('');
  
  console.log('=== SEO Foundation Complete ===');
}

run();
