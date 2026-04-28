import { Business } from '../types';
import { getCategoryLabel } from './categories';

interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface OverpassResponse {
  elements: OverpassElement[];
}

const CLOSED_KEYS = [
  'disused', 'abandoned', 'demolished', 'removed', 'razed',
  'disused:shop', 'disused:amenity', 'disused:office', 'disused:craft',
  'abandoned:shop', 'abandoned:amenity', 'abandoned:office',
];

function detectActivityStatus(tags: Record<string, string>): {
  status: Business['activityStatus'];
  reason?: string;
} {
  // Explicit closed tags
  for (const key of CLOSED_KEYS) {
    if (tags[key] !== undefined) {
      return { status: 'likely_closed', reason: `OSM тег: ${key}` };
    }
  }

  // Any key with disused: or abandoned: prefix
  for (const key of Object.keys(tags)) {
    if (key.startsWith('disused:') || key.startsWith('abandoned:') || key.startsWith('demolished:')) {
      return { status: 'likely_closed', reason: `OSM тег: ${key}` };
    }
  }

  // end_date in the past
  if (tags['end_date']) {
    const endDate = new Date(tags['end_date']);
    if (!isNaN(endDate.getTime()) && endDate < new Date()) {
      return { status: 'likely_closed', reason: `Закрито: ${tags['end_date']}` };
    }
  }

  // opening_hours = "closed" or "off"
  const oh = tags['opening_hours']?.toLowerCase();
  if (oh === 'closed' || oh === 'off' || oh === '24/7 closed') {
    return { status: 'likely_closed', reason: 'opening_hours = closed' };
  }

  // Has operational opening hours → likely active
  if (tags['opening_hours'] && oh !== 'closed') {
    return { status: 'active' };
  }

  // Has phone or website → likely active
  if (tags['phone'] || tags['contact:phone'] || tags['website'] || tags['contact:website']) {
    return { status: 'active' };
  }

  return { status: 'unknown' };
}

function buildQuery(city: string, _countryCode: string, categoryFilter: string, limit: number): string {
  const categoryTags = buildCategoryTags(categoryFilter);

  // admin_level 5-8 covers cities in all major countries:
  //   UA=8, DE=6, CA=6, US=8, PL=8, FR=8
  // We take all matching levels and union them — the largest area covers smaller ones.
  return `
[out:json][timeout:60];
(
  area["name"="${city}"]["boundary"="administrative"]["admin_level"~"^[5-9]$"];
  area["name"="${city}"]["place"~"^(city|town)$"];
)->.searchArea;
(
  ${categoryTags.map((t) => `node${t}(area.searchArea);`).join('\n  ')}
  ${categoryTags.map((t) => `way${t}(area.searchArea);`).join('\n  ')}
);
out center ${limit};
`;
}

function buildCategoryTags(categoryFilter: string): string[] {
  if (!categoryFilter) {
    return [
      '["name"]["shop"]',
      '["name"]["amenity"~"restaurant|cafe|bar|pub|fast_food|pharmacy|dentist|clinic|hospital|veterinary|car_wash|beauty_salon|driving_school|language_school|gym|nightclub|cinema|theatre|ice_cream"]',
      '["name"]["office"~"lawyer|accountant|insurance|real_estate|travel_agent|it|company|financial|advertising_agency|marketing|architect"]',
      '["name"]["craft"]',
      '["name"]["tourism"~"hotel|hostel|guest_house|spa|museum|gallery"]',
      '["name"]["leisure"~"fitness_centre|sports_centre|bowling_alley|escape_game|trampoline_park|dance|yoga"]',
      '["name"]["healthcare"]',
    ];
  }

  if (categoryFilter === 'shop') return ['["name"]["shop"]'];
  if (categoryFilter === 'office') return ['["name"]["office"]'];
  if (categoryFilter === 'craft') return ['["name"]["craft"]'];
  if (categoryFilter === 'leisure') return ['["name"]["leisure"]'];

  const [key, value] = categoryFilter.split(':');
  if (value) return [`["name"]["${key}"="${value}"]`];
  return [`["name"]["${key}"]`];
}

function parseElement(el: OverpassElement): Business | null {
  const tags = el.tags || {};
  const name = tags['name'] || tags['name:uk'] || tags['name:en'];
  if (!name) return null;

  const lat = el.lat ?? el.center?.lat ?? 0;
  const lon = el.lon ?? el.center?.lon ?? 0;

  const { key, label } = getCategoryLabel(tags);
  const { status: activityStatus, reason: closedReason } = detectActivityStatus(tags);

  const addressParts = [
    tags['addr:housenumber'],
    tags['addr:street'],
    tags['addr:city'],
  ].filter(Boolean);

  return {
    id: `${el.type}-${el.id}`,
    name,
    category: key,
    categoryUk: label,
    address: addressParts.join(', ') || tags['addr:suburb'] || '',
    phone: tags['phone'] || tags['contact:phone'] || tags['telephone'] || undefined,
    email: tags['email'] || tags['contact:email'] || undefined,
    website: normalizeWebsite(tags['website'] || tags['contact:website'] || tags['url'] || tags['contact:url']),
    openingHours: tags['opening_hours'] || undefined,
    lat,
    lon,
    tags,
    activityStatus,
    closedReason,
  };
}

function normalizeWebsite(url: string | undefined): string | undefined {
  if (!url) return undefined;
  url = url.trim();
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `https://${url}`;
}

export async function searchBusinesses(
  city: string,
  countryCode: string,
  categoryFilter: string,
  limit = 200
): Promise<Business[]> {
  const query = buildQuery(city, countryCode, categoryFilter, limit);

  const response = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Accept': 'application/json',
      'User-Agent': 'BusinessFinderApp/1.0',
    },
    body: `data=${encodeURIComponent(query)}`,
    signal: AbortSignal.timeout(65000),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Overpass API error: ${response.status} — ${text.slice(0, 200)}`);
  }

  const data: OverpassResponse = await response.json();
  const businesses: Business[] = [];
  const seenNames = new Set<string>();

  for (const el of data.elements) {
    const business = parseElement(el);
    if (!business) continue;

    const dedupeKey = `${business.name.toLowerCase()}|${business.address}`;
    if (seenNames.has(dedupeKey)) continue;
    seenNames.add(dedupeKey);

    businesses.push(business);
  }

  return businesses;
}
