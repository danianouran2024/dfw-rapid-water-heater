#!/usr/bin/env node
/**
 * setup-service-pages.mjs — Generates service page Astro components from services.md
 *
 * Usage:
 *   node setup-service-pages.mjs <sites-dir>
 *
 * Creates: src/pages/services/[slug].astro for each service
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const projectRoot = process.argv[2] || path.resolve(__dirname, '../..');
const projectPath = projectRoot;
const servicesPath = path.resolve(projectPath, 'services.md');
const servicesDir = path.resolve(projectPath, 'site', 'src', 'pages', 'services');

if (!fs.existsSync(servicesPath)) {
  console.error('❌ services.md not found');
  process.exit(1);
}

// Parse services.md
const content = fs.readFileSync(servicesPath, 'utf-8');
const lines = content.split('\n');
const services = [];
let currentService = null;

for (const line of lines) {
  const h3Match = line.match(/^### (.+)$/);
  const pMatch = line.match(/^<p>(.+)<\/p>$/);
  const ulMatch = line.match(/^[-*] (.+)$/);

  if (h3Match) {
    if (currentService) services.push(currentService);
    currentService = {
      slug: h3Match[1].toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-'),
      title: h3Match[1],
      description: '',
      features: [],
      price: '',
      duration: '',
    };
  } else if (currentService && pMatch) {
    currentService.description += pMatch[1] + ' ';
  } else if (currentService && ulMatch) {
    currentService.features.push(ulMatch[1]);
  } else if (currentService && /^\$\d+/.test(line.trim())) {
    currentService.price = line.trim();
  } else if (currentService && /^\d+ min$/.test(line.trim())) {
    currentService.duration = line.trim();
  }
}
if (currentService) services.push(currentService);

console.log(`✅ Parsed ${services.length} services from services.md\n`);

// Create service pages
fs.mkdirSync(servicesDir, { recursive: true });

for (const service of services) {
  const slug = service.slug;

  // Generate the service page
  const pageContent = `---
title: "${service.title}"
description: "${service.description || 'Water heater service'}"
layout: '../layouts/BaseLayout.astro'
---

<BaseLayout title={title} description={description} brandName="DFW Rapid Water Heater Pros">
  <section class="service-hero">
    <div class="container">
      <span class="hero-eyebrow">${service.slug} Service</span>
      <h1>${service.title}</h1>
      <p class="service-description">${service.description}</p>
    </div>
  </section>

  <section class="service-section">
    <div class="container">
      <div class="service-content">
        <div class="service-info">
          <h2>What You Need to Know</h2>
          <p>
            Our ${slug} specialists are licensed, insured, and trained to handle all makes and models.
            We offer upfront pricing with no hidden fees, 30-minute emergency dispatch, and same-day service.
          </p>
        </div>
        <div class="service-features">
          <h3>What's Included:</h3>
          <ul>
            ${service.features.map(f => `<li>${f}</li>`).join('\n')}
          </ul>
        </div>
      </div>
      <div class="service-price">
        <h2>Common Prices</h2>
        <div class="price-cards">
          ${service.price ? `<div class="price-card"><h3>${service.price}</h3><p>Service Fee</p></div>` : ''}
        </div>
      </div>
    </div>
  </section>

  <section class="cta-section">
    <div class="container">
      <div class="cta-card">
        <span class="cta-eyebrow">Still Have Questions?</span>
        <h2>Ready to Schedule?</h2>
        <p>Call our 24/7 emergency dispatch line for immediate assistance.</p>
        <a href="/contact" class="btn btn-primary btn-lg">Call (214) 555-0100</a>
      </div>
    </div>
  </section>
</BaseLayout>
`;

  const pagePath = path.join(servicesDir, `${slug}.astro`);
  fs.writeFileSync(pagePath, pageContent);
  console.log(`  Created: src/pages/services/${slug}.astro`);
}

// Create index page for services hub
const servicesIndex = `---
title: "Services"
description: "Water heater repair, replacement, tankless installation & emergency service across 15 DFW cities"
layout: "../../layouts/BaseLayout.astro"
---

<BaseLayout title={title} description={description} brandName="DFW Rapid Water Heater Pros">
  <section class="hero hero--services">
    <div class="container">
      <span class="hero-eyebrow">Services</span>
      <h1>Full Range of Water Heater Services</h1>
      <p class="hero-subtitle">
        Licensed, insured specialists providing 30-minute emergency dispatch, flat-rate pricing, and 4.9★ rated service across the DFW Metroplex. We service 15+ cities including Dallas, Plano, Frisco, Fort Worth, and more.
      </p>
    </div>
  </section>

  <section class="services-section">
    <div class="container">
      <h2 class="section-title">Our Service Categories</h2>
      <div class="services-grid">
        <a href="/service/repair" class="card card--service">
          <div class="card-icon">🔧</div>
          <h3>Water Heater Repair</h3>
          <p>Quick diagnosis & repair for all brands and models.</p>
          <span class="card-badge">Most Popular</span>
        </a>
        <a href="/service/replacement" class="card card--service">
          <div class="card-icon">🔄</div>
          <h3>Water Heater Replacement</h3>
          <p>Same-day replacement with code-compliant installation.</p>
        </a>
        <a href="/service/tankless" class="card card--service">
          <div class="card-icon">🌊</div>
          <h3>Tankless Installation</h3>
          <p>Instant hot water with tankless water heaters.</p>
        </a>
        <a href="/service/emergency" class="card card--service">
          <div class="card-icon">🚨</div>
          <h3>Emergency Repair</h3>
          <p>24/7 emergency service for sudden water heater failures.</p>
        </a>
      </div>
    </div>
  </section>

  <section class="cities-section">
    <div class="container">
      <h2 class="section-title">Serving 15 DFW Cities</h2>
      <div class="cities-grid">
        <a href="/cities/dallas" class="city-card"><span class="city-name">Dallas</span><span class="city-state">TX</span></a>
        <a href="/cities/plano" class="city-card"><span class="city-name">Plano</span><span class="city-state">TX</span></a>
        <a href="/cities/frisco" class="city-card"><span class="city-name">Frisco</span><span class="city-state">TX</span></a>
        <a href="/cities/fort-worth" class="city-card"><span class="city-name">Fort Worth</span><span class="city-state">TX</span></a>
        <a href="/cities/carrollton" class="city-card"><span class="city-name">Carrollton</span><span class="city-state">TX</span></a>
        <a href="/cities/mckinney" class="city-card"><span class="city-name">McKinney</span><span class="city-state">TX</span></a>
      </div>
    </div>
  </section>

  <section class="cta-section">
    <div class="container">
      <div class="cta-card">
        <span class="cta-eyebrow">24/7 Emergency Dispatch</span>
        <h2>Need Help Now? Call (214) 555-0100</h2>
        <p>Flat-rate pricing. No travel fee. 4.9★ rated specialists.</p>
      </div>
    </div>
  </section>
</BaseLayout>
`;

const indexPath = path.join(servicesDir, 'index.astro');
fs.writeFileSync(indexPath, servicesIndex);
console.log(`  Created: src/pages/services/index.astro\n`);

// Create contact page
const contactPage = `---
title: "Contact"
description: "24/7 DFW water heater emergency dispatch. (214) 555-0100. Licensed & insured. Serving Dallas, Plano, Frisco, Fort Worth & 11 more cities."
layout: "../../layouts/BaseLayout.astro"
---

<BaseLayout title={title} description={description} brandName="DFW Rapid Water Heater Pros">
  <section class="hero hero--contact">
    <div class="container">
      <span class="hero-eyebrow">Contact</span>
      <h1>Get Your Free Estimate</h1>
      <p class="hero-subtitle">24/7 emergency dispatch. Call us anytime — even at 3am.</p>
    </div>
  </section>

  <section class="contact-section">
    <div class="container">
      <div class="contact-grid">
        <div class="contact-info">
          <h2>Our Service Area</h2>
          <p>We proudly serve our customers across 15+ DFW cities:</p>
          <ul class="service-list">
            <li>Dallas</li>
            <li>Plano</li>
            <li>Frisco</li>
            <li>Fort Worth</li>
            <li>Carrollton</li>
            <li>McKinney</li>
            <li>Irving</li>
            <li>Garland</li>
            <li>Richardson</li>
            <li>Arlington</li>
            <li>Mesquite</li>
            <li>Denton</li>
            <li>Addison</li>
            <li>Grand Prairie</li>
            <li>低碳 City</li>
          </ul>
        </div>
        <div class="contact-form">
          <h2>Send Us a Message</h2>
          <form id="contact-form">
            <div class="form-group">
              <label for="name">Name</label>
              <input type="text" id="name" name="name" required placeholder="Your name">
            </div>
            <div class="form-group">
              <label for="phone">Phone</label>
              <input type="tel" id="phone" name="phone" required placeholder="(214) 555-0100">
            </div>
            <div class="form-group">
              <label for="email">Email</label>
              <input type="email" id="email" name="email" required placeholder="you@example.com">
            </div>
            <div class="form-group">
              <label for="service">Service Needed</label>
              <select id="service" name="service">
                <option value="repair">Water Heater Repair</option>
                <option value="replacement">Water Heater Replacement</option>
                <option value="tankless">Tankless Installation</option>
                <option value="emergency">Emergency Repair</option>
                <option value="maintenance">Tankless Maintenance</option>
                <option value="commercial">Commercial Services</option>
              </select>
            </div>
            <div class="form-group">
              <label for="message">Message</label>
              <textarea id="message" name="message" rows="4" placeholder="Describe your water heater issue..."></textarea>
            </div>
            <button type="submit" class="btn btn-primary">Send Message →</button>
            <p class="form-note">We'll respond within 30 minutes during business hours.</p>
          </form>
        </div>
      </div>
    </div>
  </section>

  <section class="contact-hero">
    <div class="container">
      <span class="hero-eyebrow">Quick Contact</span>
      <div class="contact-quick">
        <div class="quick-item">
          <span class="quick-icon">📞</span>
          <div class="quick-text">
            <span class="quick-label">24/7 Emergency Dispatch</span>
            <span class="quick-value">(214) 555-0100</span>
          </div>
        </div>
        <div class="quick-item">
          <span class="quick-icon">✉️</span>
          <div class="quick-text">
            <span class="quick-label">Email</span>
            <span class="quick-value">hello@dfwrapidwh.com</span>
          </div>
        </div>
        <div class="quick-item">
          <span class="quick-icon">📍</span>
          <div class="quick-text">
            <span class="quick-label">Service Area</span>
            <span class="quick-value">Dallas, Plano, Frisco, Fort Worth, Carrollton, McKinney + 11 more</span>
          </div>
        </div>
      </div>
    </div>
  </section>
</BaseLayout>
`;

const contactPath = path.join(servicesDir, 'contact.astro');
fs.writeFileSync(contactPath, contactPage);
console.log(`  Created: src/pages/contact.astro\n`);

console.log(`✅ Setup complete: ${services.length} service pages created`);
