export function canonicalAddress(origin, host, url) {
  const canonical = new URL(origin);
  const alternateHost = canonical.hostname.startsWith('www.')
    ? canonical.hostname.slice(4)
    : 'www.' + canonical.hostname;
  if (host?.toLowerCase() !== alternateHost) return null;
  canonical.pathname = url.pathname;
  canonical.search = url.search;
  return canonical.href;
}

export function publicFileHeaders(path, file, local) {
  const tag = `W/"${file.size}-${file.mtimeMs}"`;
  return {
    etag: tag,
    'cache-control': cachePolicy(path, local),
  };
}

function cachePolicy(path, local) {
  if (local) return 'no-cache';
  if (path.startsWith('/_astro/')) return 'public, max-age=31536000, immutable';
  return 'public, max-age=60, s-maxage=300';
}

export function matchesTag(header, etag) {
  if (!header) return false;
  return header.split(',').some((entry) => {
    const tag = entry.trim();
    return tag === '*' || tag.replace(/^W\//, '') === etag.replace(/^W\//, '');
  });
}
