#!/usr/bin/env node
/**
 * site-data.mjs — Generates src/data/site.json from site-map.csv and business/client.md
 *
 * Used by: astro-build (step 5)
 *
 * Usage:
 *   node site-data.mjs sites/<slug> --site-url <url> [--index]
 *
 * Output: sites/<slug>/site/src/data/site.json
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { parse } from 'csv-parse/sync';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Parse arguments
const args = process.argv.slice(2);
const projectRoot = args[0]; // sites/<slug>
const siteUrl = args.find(arg => arg.startsWith('--site-url='))?.split('=')[1];
const shouldIndex = args.includes('--index');

if (!projectRoot) {
  console.error('Usage: node site-data.mjs sites/<slug> --site-url <url> [--index]');
  process.exit(1);
}

const projectPath = path.resolve(__dirname, '..', projectRoot);
const siteMapPath = path.resolve(projectPath, 'site-map.csv');
const clientPath = path.resolve(projectPath, 'business', 'client.md');
const outputPath = path.resolve(projectPath, 'site', 'src', 'data', 'site.json');

// Read site-map.csv
let siteMap;
try {
  const content = fs.readFileSync(siteMapPath, 'utf-8');
  siteMap = parse(content, { columns: true, skip_empty_lines: true, trim: true });
} catch (err) {
  console.error(`Error reading site-map.csv: ${err.message}`);
  process.exit(1);
}

// Read client.md
const client = {};
if (fs.existsSync(clientPath)) {
  const content = fs.readFileSync(clientPath, 'utf-8');
  const lines = content.split('\n');
  for (const line of lines) {
    if (line.startsWith('**') && line.includes('**')) {
      const [key, ...val] = line.replace('**', '').trim().split('**');
      if (key && val) {
        const keyName = key.trim().replace(/:/g, '').toLowerCase().replace(/\s+/g, '-');
        client[keyName] = val.join('**').trim();
      }
    }
  }
}

// Generate site.json
const siteData = {
  siteName: client.name || 'DFW Rapid Water Heater Pros',
  siteDescription: client.description || 'Fast, reliable water heater repair and replacement across the DFW Metroplex.',
  siteUrl: siteUrl || 'https://waterheaterdfw.com',
  canonicalUrl: siteUrl || 'https://waterheaterdfw.com',
  index: shouldIndex !== false,
  servicePages: siteMap.filter(p => p.page_type === 'service' || p.page_type === 'city-service' || p.page_type === 'commercial' || p.page_type === 'emergency'),
  pages: siteMap.map(p => ({
    url: p.url,
    type: p.page_type,
    title: p.h1_suggestion || p.cluster_name,
    description: p.meta_description,
    primaryKeyword: p.primary_keyword,
    priority: p.priority,
  })),
  business: {
    name: client.name || 'DFW Rapid Water Heater Pros',
    phone: client.phone || '(214) 555-0100',
    email: client.email || 'hello@dfwrapidwh.com',
    address: client.address || 'Dallas, TX 75201',
    serviceArea: client.service_area || 'Dallas, Plano, Frisco, Fort Worth, Carrollton, McKinney, Irving, Garland, Richardson, Arlington, Mesquite, Denton',
  },
};

// Ensure output directory exists
const outputDir = path.dirname(outputPath);
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

fs.writeFileSync(outputPath, JSON.stringify(siteData, null, 2));

console.log(`✅ Site data generated: ${outputPath}`);
console.log(`   Site: ${siteData.siteName}`);
console.log(`   Pages: ${siteData.pages.length}`);
console.log(`   Indexable: ${siteData.index}`);
