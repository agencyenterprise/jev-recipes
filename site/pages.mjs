import { escapeHtml as html } from './render.js';

export { siteDocPath, siteDocs } from '../scripts/lib/site-docs.mjs';

export const source = 'https://github.com/agencyenterprise/jev-recipes';
export const maintainer = { name: 'Jeff Patterson', url: 'https://github.com/jpatterson933' };
export const description =
  'Jev recipes is a TypeScript library for route decisions, review results, and evidence. Use this guide to inspect recipes, run examples, and evaluate accuracy.';

export function siteOrigin(value = 'https://jev-recipes.com') {
  const url = new URL(value);
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  )
    throw new Error(
      'SITE_URL must be an HTTP(S) origin without a path, credentials, query, or hash.',
    );
  return url.origin;
}

function jsonLd(data) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function metadata({
  origin,
  path = '/',
  title,
  summary,
  type = 'WebPage',
  updatedAt = null,
  alternates = [],
}) {
  const url = origin + path;
  const dated = updatedAt ? { dateModified: updatedAt } : {};
  return `<link rel="canonical" href="${html(url)}" />
    <meta name="author" content="${html(maintainer.name)}" />
    ${alternates.map((alternate) => `<link rel="alternate" type="${html(alternate.type)}" href="${html(alternate.href)}" />`).join('\n    ')}
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Jev recipes" />
    <meta property="og:title" content="${html(title)}" />
    <meta property="og:description" content="${html(summary)}" />
    <meta property="og:url" content="${html(url)}" />
    <script type="application/ld+json">${jsonLd({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Person',
          '@id': origin + '/#maintainer',
          name: maintainer.name,
          url: maintainer.url,
          sameAs: [maintainer.url],
        },
        {
          '@type': 'Organization',
          '@id': origin + '/#contributors',
          name: 'jev-recipes contributors',
          url: source,
          member: { '@id': origin + '/#maintainer' },
        },
        {
          '@type': 'WebSite',
          '@id': origin + '/#website',
          name: 'Jev recipes',
          url: origin + '/',
          publisher: { '@id': origin + '/#contributors' },
        },
        {
          '@type': type,
          '@id': url,
          url,
          name: title,
          description: summary,
          inLanguage: 'en',
          isPartOf: { '@id': origin + '/#website' },
          author: { '@id': origin + '/#maintainer' },
          publisher: { '@id': origin + '/#contributors' },
          ...dated,
        },
        ...(path === '/'
          ? [
              {
                '@type': 'SoftwareSourceCode',
                name: 'jev-recipes',
                description,
                codeRepository: source,
                programmingLanguage: 'TypeScript',
                license: source + '/blob/main/LICENSE',
                author: { '@id': origin + '/#contributors' },
                maintainer: { '@id': origin + '/#maintainer' },
              },
            ]
          : []),
      ],
    })}</script>`;
}

export function withContents(content) {
  const links = [];
  const used = new Set([...content.matchAll(/id="([^"]+)"/g)].map((match) => match[1]));
  const body = content.replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/g, (heading, attributes, label) => {
    let id = attributes.match(/id="([^"]+)"/)?.[1];
    if (!id) {
      const base =
        label
          .replace(/<[^>]+>/g, '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'section';
      id = base;
      let count = 2;
      while (used.has(id)) id = `${base}-${count++}`;
      used.add(id);
      heading = `<h2${attributes} id="${id}">${label}</h2>`;
    }
    links.push(`<a href="#${id}">${label.replace(/<[^>]+>/g, '')}</a>`);
    return heading;
  });
  return `<aside class="guide-toc" aria-label="On this page"><details class="contents-disclosure" open><summary>On this page</summary><nav>${links.join('')}</nav></details></aside><article class="guide" id="guide-content">${body}</article>`;
}

export { recipeMetadata as recipePage };

export function recipeMetadata(recipe, origin) {
  return metadata({
    origin,
    path: `/recipes/${recipe.id}/`,
    title: `${recipe.title} | Jev recipes`,
    summary: recipe.description,
    type: 'TechArticle',
    updatedAt: recipe.updatedAt,
    alternates: [
      { type: 'text/markdown', href: `${origin}/recipes/${recipe.id}/index.md` },
      { type: 'application/json', href: `${origin}/recipes/${recipe.id}.json` },
    ],
  });
}

export function sitemap(pages, origin) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages
    .map(
      ({ path, updatedAt }) =>
        `<url><loc>${html(origin + path)}</loc>${updatedAt ? `<lastmod>${html(updatedAt)}</lastmod>` : ''}</url>`,
    )
    .join('')}</urlset>\n`;
}
