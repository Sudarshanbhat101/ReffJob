const LINKEDIN_HOSTS = ['linkedin.com', 'www.linkedin.com'];

export function isValidJobUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return ['http:', 'https:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

export function normalizeJobUrl(url: string): string {
  const parsed = new URL(url);
  parsed.hash = '';
  parsed.search = parsed.searchParams.has('utm_source') ? '' : parsed.search;
  return parsed.toString();
}

export function detectSource(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    if (LINKEDIN_HOSTS.some((h) => host.endsWith(h.replace(/^www\./, '')))) return 'linkedin';
    if (host.includes('careers') || host.includes('jobs')) return 'careers_portal';
    return 'generic';
  } catch {
    return 'manual';
  }
}

/** Light metadata extraction without aggressive scraping */
export async function extractJobMetadata(url: string): Promise<{
  normalizedUrl: string;
  source: string;
  title?: string;
  company?: string;
  location?: string;
  description?: string;
}> {
  const normalizedUrl = normalizeJobUrl(url);
  const source = detectSource(url);
  let title: string | undefined;
  let company: string | undefined;

  if (source === 'linkedin') {
    const parts = new URL(url).pathname.split('/').filter(Boolean);
    const jobIdx = parts.indexOf('jobs');
    if (jobIdx >= 0 && parts[jobIdx + 2]) {
      title = decodeURIComponent(parts[jobIdx + 2].replace(/-/g, ' '));
    }
    company = 'LinkedIn Listing';
  }

  return { normalizedUrl, source, title, company, location: undefined, description: undefined };
}
