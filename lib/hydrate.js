/**
 * Serve-time hydration for the Flabs website builder.
 *
 * The stored HTML is a pure TEMPLATE: the AI authors only static HTML/Tailwind
 * and leaves placeholders for ALL lab data. Everything is resolved here, live,
 * from the site's `settings` (static identity/branding/contact/socials) and
 * `config` (dynamic catalog). The same logic runs in the admin preview so the
 * editor matches the published site exactly.
 *
 * Tag system
 *   {{TAG}}                inline value (escaped). Empty -> "".
 *   {{#KEY}}…{{/KEY}}      section kept only when KEY has a value (else removed).
 *   {{^KEY}}…{{/KEY}}      section kept only when KEY is EMPTY (fallback content).
 *   {{SOCIAL_LINKS}}       icon row for the non-empty social profiles.
 *   {{BUSINESS_HOURS}}     formatted opening-hours list.
 *   [CENTERS LIST] etc.    dynamic catalog blocks (centers/packages/tests/pricing).
 *
 * Smart by design: anything without a value is omitted — no broken images, no
 * empty "₹" prices, no raw [BRACKETS] or {{TAGS}} ever leak to a visitor.
 */

function esc(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const money = (price, currency = 'INR') => {
  if (price == null || price === '') return '';
  const symbol = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : `${currency} `;
  return `${symbol}${Number(price).toLocaleString('en-IN')}`;
};

// ---------------------------------------------------------------------------
// Dynamic catalog cards ([SQUARE-BRACKET] tags)
// ---------------------------------------------------------------------------
function centerCard(c) {
  if (!c) return '';
  return `<div class="rounded-xl border border-gray-200 p-5 text-left">
    ${c.name ? `<h3 class="font-semibold text-lg">${esc(c.name)}</h3>` : ''}
    ${c.address ? `<p class="text-sm opacity-70 mt-1">${esc(c.address)}</p>` : ''}
    ${c.phone ? `<p class="text-sm mt-2">📞 ${esc(c.phone)}</p>` : ''}
  </div>`;
}

function packageCard(p) {
  if (!p) return '';
  const tests = Array.isArray(p.tests) ? p.tests : [];
  const price = money(p.price, p.currency);
  return `<div class="rounded-xl border border-gray-200 p-6 text-left flex flex-col">
    <h3 class="font-bold text-xl">${esc(p.name)}</h3>
    ${p.code ? `<p class="opacity-60 mt-1 text-xs uppercase tracking-wide">${esc(p.code)}</p>` : ''}
    ${tests.length ? `<ul class="mt-3 text-sm space-y-1">${tests.map((t) => `<li>• ${esc(t)}</li>`).join('')}</ul>` : ''}
    ${price ? `<div class="mt-auto pt-4 text-2xl font-extrabold">${price}</div>` : ''}
  </div>`;
}

function testChip(t) {
  if (!t) return '';
  const label = typeof t === 'string' ? t : t.name;
  const price = typeof t === 'object' ? money(t.price, t.currency) : '';
  return `<span class="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-gray-300 text-sm">${esc(label)}${price ? `<b>${price}</b>` : ''}</span>`;
}

function pricingBlock(config) {
  const note = config.pricing?.note ? `<p>${esc(config.pricing.note)}</p>` : '';
  const rows = (config.packages || [])
    .filter((p) => p.price != null && p.price !== '')
    .map((p) => `<div class="flex justify-between py-2 border-b border-gray-200"><span>${esc(p.name)}</span><b>${money(p.price, p.currency)}</b></div>`)
    .join('');
  if (!note && !rows) return '';
  return `${rows ? `<div class="space-y-2 text-left max-w-md mx-auto">${rows}</div>` : ''}${note ? `<div class="mt-4 opacity-70">${note}</div>` : ''}`;
}

// ---------------------------------------------------------------------------
// Socials
// ---------------------------------------------------------------------------
const SOCIAL_ICONS = {
  facebook: '<path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5 3.66 9.15 8.44 9.94v-7.03H7.9v-2.9h2.54V9.85c0-2.51 1.49-3.9 3.78-3.9 1.1 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.78-1.63 1.57v1.88h2.78l-.44 2.9h-2.34V22c4.78-.79 8.44-4.94 8.44-9.94z"/>',
  instagram: '<path d="M12 2c2.72 0 3.06.01 4.12.06 1.07.05 1.8.22 2.43.47.66.25 1.22.6 1.77 1.15.55.55.9 1.11 1.15 1.77.25.63.42 1.36.47 2.43.05 1.06.06 1.4.06 4.12s-.01 3.06-.06 4.12c-.05 1.07-.22 1.8-.47 2.43a4.9 4.9 0 0 1-1.15 1.77c-.55.55-1.11.9-1.77 1.15-.63.25-1.36.42-2.43.47-1.06.05-1.4.06-4.12.06s-3.06-.01-4.12-.06c-1.07-.05-1.8-.22-2.43-.47a4.9 4.9 0 0 1-1.77-1.15 4.9 4.9 0 0 1-1.15-1.77c-.25-.63-.42-1.36-.47-2.43C2.01 15.06 2 14.72 2 12s.01-3.06.06-4.12c.05-1.07.22-1.8.47-2.43.25-.66.6-1.22 1.15-1.77.55-.55 1.11-.9 1.77-1.15.63-.25 1.36-.42 2.43-.47C8.94 2.01 9.28 2 12 2zm0 1.8c-2.67 0-2.99.01-4.04.06-.98.04-1.5.21-1.86.35-.47.18-.8.4-1.15.75-.35.35-.57.68-.75 1.15-.14.36-.31.88-.35 1.86-.05 1.05-.06 1.37-.06 4.04s.01 2.99.06 4.04c.04.98.21 1.5.35 1.86.18.47.4.8.75 1.15.35.35.68.57 1.15.75.36.14.88.31 1.86.35 1.05.05 1.37.06 4.04.06s2.99-.01 4.04-.06c.98-.04 1.5-.21 1.86-.35.47-.18.8-.4 1.15-.75.35-.35.57-.68.75-1.15.14-.36.31-.88.35-1.86.05-1.05.06-1.37.06-4.04s-.01-2.99-.06-4.04c-.04-.98-.21-1.5-.35-1.86a3.1 3.1 0 0 0-.75-1.15 3.1 3.1 0 0 0-1.15-.75c-.36-.14-.88-.31-1.86-.35-1.05-.05-1.37-.06-4.04-.06zm0 3.06a5.14 5.14 0 1 1 0 10.28 5.14 5.14 0 0 1 0-10.28zm0 8.48a3.34 3.34 0 1 0 0-6.68 3.34 3.34 0 0 0 0 6.68zm6.54-8.68a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0z"/>',
  twitter: '<path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.22-6.82-5.97 6.82H1.66l7.73-8.84L1.24 2.25h6.83l4.71 6.23 5.46-6.23zm-1.16 17.52h1.83L7.01 4.13H5.05l12.03 15.64z"/>',
  linkedin: '<path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.13 1.45-2.13 2.94v5.67H9.35V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.07 2.07 0 1 1 0-4.14 2.07 2.07 0 0 1 0 4.14zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.22.79 24 1.77 24h20.45c.98 0 1.78-.78 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/>',
  youtube: '<path d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.51A3.02 3.02 0 0 0 .5 6.2C0 8.08 0 12 0 12s0 3.92.5 5.8a3.02 3.02 0 0 0 2.12 2.14c1.88.51 9.38.51 9.38.51s7.5 0 9.38-.51a3.02 3.02 0 0 0 2.12-2.14C24 15.92 24 12 24 12s0-3.92-.5-5.8zM9.6 15.6V8.4l6.2 3.6-6.2 3.6z"/>',
};
const SOCIAL_LABEL = { facebook: 'Facebook', instagram: 'Instagram', twitter: 'X', linkedin: 'LinkedIn', youtube: 'YouTube' };

function socialLinks(social = {}) {
  const items = Object.keys(SOCIAL_ICONS)
    .filter((k) => social[k] && String(social[k]).trim())
    .map((k) => {
      const href = String(social[k]).trim();
      return `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer" aria-label="${SOCIAL_LABEL[k]}" class="inline-flex opacity-70 hover:opacity-100 transition-opacity">
        <svg viewBox="0 0 24 24" fill="currentColor" class="w-5 h-5">${SOCIAL_ICONS[k]}</svg>
      </a>`;
    });
  if (!items.length) return '';
  return `<div class="flex items-center gap-4">${items.join('')}</div>`;
}

function businessHours(hours = []) {
  const rows = (Array.isArray(hours) ? hours : [])
    .filter((h) => h && h.day)
    .map((h) => {
      const val = h.closed ? 'Closed' : [h.open, h.close].filter(Boolean).join(' – ');
      return `<li class="flex justify-between gap-6"><span>${esc(h.day)}</span><span>${esc(val || '—')}</span></li>`;
    });
  if (!rows.length) return '';
  return `<ul class="space-y-1 text-sm">${rows.join('')}</ul>`;
}

// ---------------------------------------------------------------------------
// Static {{TAG}} values + presence flags
// ---------------------------------------------------------------------------
function buildContext(settings = {}, config = {}) {
  const s = settings || {};
  const social = s.social || {};
  const cc = String(s.countryCode || '').replace(/[^\d]/g, '');
  const phone = String(s.contact || '');
  const phoneFull = phone ? `${cc ? `+${cc} ` : ''}${phone}` : '';
  const year = String(new Date().getFullYear());

  const values = {
    LAB_NAME: s.labName || '',
    TAGLINE: s.tagline || '',
    DESCRIPTION: s.description || '',
    RESEARCH_DOMAIN: s.researchDomain || '',
    ADMIN_NAME: s.adminName || '',
    CONTACT: phone,
    PHONE: phone,
    PHONE_FULL: phoneFull,
    COUNTRY_CODE: cc,
    EMAIL: s.email || '',
    WHATSAPP: String(s.whatsapp || '').replace(/[^\d]/g, ''),
    ADDRESS: s.address || '',
    CITY: s.city || '',
    GOOGLE_MAPS_URL: s.googleMapsUrl || '',
    LOGO_URL: s.logoUrl || '',
    FAVICON_URL: s.faviconUrl || '',
    GST_NUMBER: s.gstNumber || '',
    FACEBOOK_URL: social.facebook || '',
    INSTAGRAM_URL: social.instagram || '',
    TWITTER_URL: social.twitter || '',
    LINKEDIN_URL: social.linkedin || '',
    YOUTUBE_URL: social.youtube || '',
    YEAR: year,
  };

  // Section presence flags — also cover catalog + composite keys.
  const has = {};
  for (const [k, v] of Object.entries(values)) has[k] = !!String(v).trim();
  has.YEAR = true;
  has.CENTERS = (config.centers || []).length > 0;
  has.PACKAGES = (config.packages || []).length > 0;
  has.TESTS = (config.tests || []).length > 0;
  has.PRICING = !!pricingBlock(config);
  has.SOCIALS = !!socialLinks(social);
  has.SOCIAL_LINKS = has.SOCIALS;
  has.BUSINESS_HOURS = !!businessHours(s.businessHours);

  return { values, has };
}

// Resolve {{#KEY}}…{{/KEY}} and {{^KEY}}…{{/KEY}} sections (innermost-first).
function resolveSections(html, has) {
  const re = /\{\{([#^])([A-Z0-9_]+)\}\}([\s\S]*?)\{\{\/\2\}\}/;
  let out = html;
  let guard = 0;
  let m;
  while ((m = re.exec(out)) && guard++ < 2000) {
    const [full, kind, key, inner] = m;
    const present = !!has[key];
    const keep = kind === '#' ? present : !present;
    out = out.slice(0, m.index) + (keep ? inner : '') + out.slice(m.index + full.length);
  }
  return out;
}

export function hydrate(html, config = {}, settings = {}) {
  const centers = config.centers || [];
  const packages = config.packages || [];
  const tests = config.tests || [];
  const { values, has } = buildContext(settings, config);

  let out = html || '';

  // 1) Conditional sections first (so empty blocks are removed wholesale).
  out = resolveSections(out, has);

  // Did the author place a social slot that survived the section pass?
  const hadSocialSlot = /\{\{\s*SOCIAL_LINKS\s*\}\}/.test(out);

  // 2) Block tags.
  out = out.replace(/\{\{\s*SOCIAL_LINKS\s*\}\}/g, socialLinks(settings.social));
  out = out.replace(/\{\{\s*BUSINESS_HOURS\s*\}\}/g, businessHours(settings.businessHours));

  // 3) Dynamic catalog list tags. Empty -> "" (smart omission).
  out = out.replace(/\[CENTERS LIST\]/g, centers.map(centerCard).join(''));
  out = out.replace(/\[PACKAGES\]/g, packages.map(packageCard).join(''));
  out = out.replace(/\[TESTS\]/g, tests.map(testChip).join(''));
  out = out.replace(/\[PRICING INFO\]/g, pricingBlock(config));
  out = out.replace(/\[CENTER\s+(\d+)\]/g, (_, n) => centerCard(centers[Number(n) - 1]));
  out = out.replace(/\[PACKAGE\s+(\d+)\]/g, (_, n) => packageCard(packages[Number(n) - 1]));
  out = out.replace(/\[TEST\s+(\d+)\]/g, (_, n) => testChip(tests[Number(n) - 1]));

  // 4) Inline static value tags (escaped). Unknown {{TAG}} -> "".
  out = out.replace(/\{\{\s*([A-Z0-9_]+)\s*\}\}/g, (_, key) =>
    Object.prototype.hasOwnProperty.call(values, key) ? esc(values[key]) : ''
  );

  // 5) Fallback: if socials exist but the author never placed {{SOCIAL_LINKS}},
  //    auto-append them into the footer (or before </body>).
  if (has.SOCIALS && !hadSocialSlot) {
    const block = `<div data-wb-socials class="flex justify-center py-4">${socialLinks(settings.social)}</div>`;
    if (/<\/footer>/i.test(out)) out = out.replace(/<\/footer>/i, `${block}</footer>`);
    else if (/<\/body>/i.test(out)) out = out.replace(/<\/body>/i, `${block}</body>`);
  }

  // 6) Tolerance pass: strip any leftover placeholder syntax so nothing leaks.
  out = out.replace(/\{\{[#^/]?[A-Z0-9_]*\}\}/g, '');
  out = out.replace(/\[[A-Z][A-Z0-9 ]*\d*\]/g, '');

  return out;
}
