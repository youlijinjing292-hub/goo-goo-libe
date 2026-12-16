/**
 * 構造化データ（JSON-LD）。全ページで @graph にまとめて出力し、@id で互いを参照する（site-blueprint.md §4-3）。
 * 住所・電話は site.json だけを参照するので、表記ゆれが起きない。
 */
import { site, absUrl, isConfigured, bunkoHours } from './site';
import type { CalEvent } from './events';
import { venueOf } from './events';

const ORG = absUrl('/#org');
const BOOKS = absUrl('/#books');
const BUNKO = absUrl('/#bunko');
const HOUSE = absUrl('/#house');
const WEBSITE = absUrl('/#website');

type Node = Record<string, unknown>;

function postalAddress() {
  return {
    '@type': 'PostalAddress',
    postalCode: site.address.postalCode,
    addressRegion: site.address.region,
    addressLocality: site.address.locality,
    streetAddress: site.address.street,
    addressCountry: 'JP',
  };
}
function geo() {
  const g = site.address.geo;
  return typeof g.latitude === 'number' && typeof g.longitude === 'number'
    ? { '@type': 'GeoCoordinates', latitude: g.latitude, longitude: g.longitude }
    : undefined;
}
const telIntl = (t: string) => '+81-' + t.replace(/^0/, '');

export function orgNode(): Node {
  const sameAs = [site.social.x, site.social.facebook, site.social.instagram, site.social.syncable, 'https://current.ndl.go.jp/e2828']
    .filter(isConfigured);
  return {
    '@type': 'NGO',
    '@id': ORG,
    name: site.orgName,
    alternateName: [site.orgShortName, site.orgNameKana, 'good-good-Librarian'],
    url: absUrl('/'),
    logo: absUrl('/og/logo.png'),
    image: absUrl('/og/default.png'),
    description: site.summary,
    slogan: site.catchcopy,
    foundingDate: site.foundingDate,
    address: postalAddress(),
    telephone: telIntl(site.tel),
    faxNumber: telIntl(site.fax),
    email: site.email,
    sameAs,
    areaServed: [
      { '@type': 'City', name: '武蔵野市' },
      { '@type': 'City', name: '中野区' },
    ],
    knowsAbout: ['図書館司書', '絵本の読み聞かせ', 'おはなし会', '子ども文庫', '移動図書館', '選書', '子育て支援'],
    subOrganization: [{ '@id': BOOKS }, { '@id': BUNKO }],
    location: { '@id': HOUSE },
  };
}

function openingHours(list: { days: string[]; opens: string; closes: string }[]) {
  return list.map((h) => ({
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: h.days.map((d) => `https://schema.org/${d}`),
    opens: h.opens,
    closes: h.closes,
  }));
}

export function booksNode(): Node {
  const node: Node = {
    '@type': 'BookStore',
    '@id': BOOKS,
    name: site.house.floor1.name,
    alternateName: 'ぐーぐーぶっくす（NPO法人ぐーぐーらいぶ）',
    description: 'NPO法人ぐーぐーらいぶが運営する本屋です。ぐーぐーさん家（武蔵野市吉祥寺本町2-19-10）の1階にあり、古書を含む本を販売しています。',
    url: absUrl('/books/'),
    image: absUrl('/og/default.png'),
    parentOrganization: { '@id': ORG },
    containedInPlace: { '@id': HOUSE },
    address: postalAddress(),
    telephone: telIntl(site.tel),
  };
  const g = geo();
  if (g) node.geo = g;
  if (site.books.openingHours.length) node.openingHoursSpecification = openingHours(site.books.openingHours as never);
  return node;
}

export function bunkoNode(): Node {
  const node: Node = {
    '@type': 'Library',
    '@id': BUNKO,
    name: site.house.floor2.name,
    description: 'NPO法人ぐーぐーらいぶが運営している、子ども優先の親子のための小さな図書館です。',
    url: absUrl('/bunko/'),
    parentOrganization: { '@id': ORG },
    containedInPlace: { '@id': HOUSE },
    address: postalAddress(),
    telephone: telIntl(site.tel),
    isAccessibleForFree: false,
    openingHoursSpecification: openingHours(bunkoHours.openingHours),
  };
  const g = geo();
  if (g) node.geo = g;
  return node;
}

export function houseNode(): Node {
  const node: Node = {
    '@type': 'Place',
    '@id': HOUSE,
    name: site.house.name,
    address: postalAddress(),
    containsPlace: [{ '@id': BOOKS }, { '@id': BUNKO }],
    hasMap: site.address.mapUrl,
  };
  const g = geo();
  if (g) node.geo = g;
  return node;
}

export function websiteNode(): Node {
  return { '@type': 'WebSite', '@id': WEBSITE, name: site.orgShortName, url: absUrl('/'), inLanguage: 'ja', publisher: { '@id': ORG } };
}

export interface Crumb { name: string; path: string }
export function breadcrumbNode(path: string, crumbs: Crumb[]): Node {
  return {
    '@type': 'BreadcrumbList',
    '@id': absUrl(path) + '#breadcrumb',
    itemListElement: [{ name: 'ホーム', path: '/' }, ...crumbs].map((c, i) => ({
      '@type': 'ListItem', position: i + 1, name: c.name, item: absUrl(c.path),
    })),
  };
}

export function webPageNode(opts: { path: string; title: string; description: string; about?: ('org' | 'books' | 'bunko')[]; type?: string; hasBreadcrumb: boolean }): Node {
  const aboutMap = { org: ORG, books: BOOKS, bunko: BUNKO };
  return {
    '@type': opts.type ?? 'WebPage',
    '@id': absUrl(opts.path),
    url: absUrl(opts.path),
    name: opts.title,
    description: opts.description,
    inLanguage: 'ja',
    isPartOf: { '@id': WEBSITE },
    about: (opts.about ?? ['org']).map((k) => ({ '@id': aboutMap[k] })),
    ...(opts.hasBreadcrumb ? { breadcrumb: { '@id': absUrl(opts.path) + '#breadcrumb' } } : {}),
  };
}

export function articleNode(opts: { path: string; title: string; date: Date; image?: string; description: string }): Node {
  return {
    '@type': 'BlogPosting',
    '@id': absUrl(opts.path) + '#article',
    headline: opts.title.slice(0, 110),
    datePublished: opts.date.toISOString(),
    dateModified: opts.date.toISOString(),
    description: opts.description,
    image: opts.image ? absUrl(opts.image) : absUrl('/og/default.png'),
    author: { '@id': ORG },
    publisher: { '@id': ORG },
    mainEntityOfPage: { '@id': absUrl(opts.path) },
    inLanguage: 'ja',
  };
}

export function eventNode(e: CalEvent, path: string): Node {
  const v = venueOf(e);
  const online = v?.online;
  const location = online
    ? { '@type': 'VirtualLocation', url: absUrl(path) }
    : {
        '@type': 'Place',
        name: v?.name ?? (e.venueRaw || site.house.name),
        address: v?.address
          ? { '@type': 'PostalAddress', streetAddress: v.address, addressCountry: 'JP' }
          : (v?.isHome || !e.venueRaw ? postalAddress() : e.venueRaw),
      };
  const node: Node = {
    '@type': 'Event',
    '@id': absUrl(path) + '#event',
    name: e.title,
    startDate: e.start,
    endDate: e.end,
    eventStatus: e.cancelled ? 'https://schema.org/EventCancelled' : 'https://schema.org/EventScheduled',
    eventAttendanceMode: online ? 'https://schema.org/OnlineEventAttendanceMode' : 'https://schema.org/OfflineEventAttendanceMode',
    location,
    organizer: { '@id': ORG },
    description: e.summary || e.title,
    image: absUrl('/og/default.png'),
    url: absUrl(path),
  };
  return node;
}

export function faqNode(path: string, items: { q: string; a: string }[]): Node {
  return {
    '@type': 'FAQPage',
    '@id': absUrl(path) + '#faq',
    mainEntity: items.map((i) => ({ '@type': 'Question', name: i.q, acceptedAnswer: { '@type': 'Answer', text: i.a } })),
  };
}

export function itemListNode(path: string, urls: string[]): Node {
  return {
    '@type': 'ItemList',
    '@id': absUrl(path) + '#list',
    itemListElement: urls.map((u, i) => ({ '@type': 'ListItem', position: i + 1, url: absUrl(u) })),
  };
}

/** ページ共通の @graph（団体・本屋・文庫・建物・サイト）に、ページ固有のノードを足す */
export function buildGraph(extra: Node[]): string {
  const graph = [orgNode(), booksNode(), bunkoNode(), houseNode(), websiteNode(), ...extra];
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}
