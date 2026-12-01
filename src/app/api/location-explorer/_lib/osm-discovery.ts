import type {
  BusinessCategory,
  DiscoveredBusinessDetails,
  DiscoveredBusinessSummary,
  DiscoveryApiErrorResponse,
  GeocodedLocationCenter,
} from "@/features/location-explorer/types/location-explorer.types";

const NOMINATIM_SEARCH_ENDPOINT = "https://nominatim.openstreetmap.org/search";
const NOMINATIM_LOOKUP_ENDPOINT = "https://nominatim.openstreetmap.org/lookup";
const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
] as const;
const GEOAPIFY_PLACES_ENDPOINT = "https://api.geoapify.com/v2/places";
const GEOAPIFY_DETAILS_ENDPOINT = "https://api.geoapify.com/v2/place-details";

const CACHE_TTL_MS = 1000 * 60 * 3;
const MAX_CACHE_ENTRIES = 100;

interface CacheEntry<T> {
  readonly expiresAt: number;
  readonly value: T;
}

const geocodeCache = new Map<string, CacheEntry<GeocodedLocationCenter>>();
const searchCache = new Map<
  string,
  CacheEntry<{
    readonly businesses: readonly DiscoveredBusinessSummary[];
    readonly providerLabel: string;
  }>
>();
const detailsCache = new Map<string, CacheEntry<DiscoveredBusinessDetails>>();
let lastNominatimCallMs = 0;

async function waitForNominatimSlot(): Promise<void> {
  const elapsed = Date.now() - lastNominatimCallMs;
  if (elapsed < 1050) {
    await new Promise((resolve) => setTimeout(resolve, 1050 - elapsed));
  }
  lastNominatimCallMs = Date.now();
}

function getOsmUserAgent(): string {
  return (
    process.env.OSM_USER_AGENT?.trim() ||
    "CodeBazaCRM-LocationExplorer/1.0"
  );
}

export function getServerGeoapifyKey(): string | undefined {
  const key = process.env.GEOAPIFY_API_KEY?.trim();
  return key || undefined;
}

function setBoundedCache<T>(
  cache: Map<string, CacheEntry<T>>,
  key: string,
  value: T,
): void {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) {
      cache.delete(oldestKey);
    }
  }
  cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, value });
}

function getCachedValue<T>(
  cache: Map<string, CacheEntry<T>>,
  key: string,
): T | null {
  const entry = cache.get(key);
  if (!entry) {
    return null;
  }
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function sanitizeHttpUrl(raw?: string | null): string | undefined {
  if (!raw) {
    return undefined;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return undefined;
  }
  const candidate =
    trimmed.startsWith("http://") || trimmed.startsWith("https://")
      ? trimmed
      : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

interface NominatimItem {
  readonly osm_type?: "node" | "way" | "relation";
  readonly osm_id?: number;
  readonly name?: string;
  readonly lat?: string;
  readonly lon?: string;
  readonly display_name?: string;
  readonly class?: string;
  readonly type?: string;
  readonly address?: {
    readonly house_number?: string;
    readonly road?: string;
    readonly city?: string;
    readonly town?: string;
    readonly village?: string;
    readonly county?: string;
    readonly state_district?: string;
    readonly suburb?: string;
    readonly neighbourhood?: string;
    readonly postcode?: string;
    readonly state?: string;
  };
  readonly extratags?: Readonly<Record<string, string>>;
}

export interface StructuredLocationInput {
  readonly district?: string;
  readonly pincode?: string;
  readonly particularLocation?: string;
}

function buildNominatimGeocodeCandidates(
  input: StructuredLocationInput,
): readonly string[] {
  const district = input.district?.trim() ?? "";
  const pincode = input.pincode?.trim() ?? "";
  const particularLocation = input.particularLocation?.trim() ?? "";

  const candidates: string[] = [];
  const pushUnique = (parts: readonly string[]) => {
    const joined = parts
      .map((item) => item.trim())
      .filter(Boolean)
      .join(", ");
    if (joined && !candidates.includes(joined)) {
      candidates.push(joined);
    }
  };

  if (particularLocation && district && pincode) {
    pushUnique([particularLocation, district, pincode]);
  }
  if (particularLocation && district) {
    pushUnique([particularLocation, district]);
  }
  if (particularLocation && pincode) {
    pushUnique([particularLocation, pincode]);
  }
  if (particularLocation) {
    pushUnique([particularLocation]);
  }
  if (district && pincode) {
    pushUnique([district, pincode]);
  }
  if (pincode) {
    pushUnique([`${pincode}, India`]);
    pushUnique([pincode]);
  }
  if (district) {
    pushUnique([district]);
  }

  return candidates;
}

export async function geocodeLocationWithNominatim(
  locationInput: string | StructuredLocationInput,
): Promise<
  | { readonly ok: true; readonly center: GeocodedLocationCenter }
  | {
      readonly ok: false;
      readonly status: number;
      readonly body: DiscoveryApiErrorResponse;
    }
> {
  const normalized: StructuredLocationInput =
    typeof locationInput === "string"
      ? { particularLocation: locationInput.trim() }
      : {
          district: locationInput.district?.trim() ?? "",
          pincode: locationInput.pincode?.trim() ?? "",
          particularLocation: locationInput.particularLocation?.trim() ?? "",
        };

  const candidates = buildNominatimGeocodeCandidates(normalized);
  const displayLabel =
    [
      normalized.particularLocation,
      normalized.district,
      normalized.pincode,
    ]
      .filter(Boolean)
      .join(", ") || "Entered location";

  const cacheKey = `${normalized.particularLocation ?? ""}|${normalized.district ?? ""}|${normalized.pincode ?? ""}`.toLowerCase();
  const cached = getCachedValue(geocodeCache, cacheKey);
  if (cached) {
    return { ok: true, center: cached };
  }

  for (const queryString of candidates) {
    await waitForNominatimSlot();

    const url = new URL(NOMINATIM_SEARCH_ENDPOINT);
    url.searchParams.set("q", queryString);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("limit", "1");

    try {
      const response = await fetch(url.toString(), {
        method: "GET",
        headers: {
          "User-Agent": getOsmUserAgent(),
          Accept: "application/json",
          "Accept-Language": "en",
        },
        signal: AbortSignal.timeout(10000),
      });

      if (response.status === 429) {
        return {
          ok: false,
          status: 429,
          body: {
            error: "PROVIDER_RATE_LIMITED",
            message:
              "OpenStreetMap geocoding is temporarily rate-limited. Please wait a few seconds and retry.",
          },
        };
      }

      if (!response.ok) {
        return {
          ok: false,
          status: 502,
          body: {
            error: "PROVIDER_UNAVAILABLE",
            message: `OpenStreetMap geocoding failed with status ${response.status}.`,
          },
        };
      }

      const items = (await response.json()) as readonly NominatimItem[];
      const top = items[0];
      if (!top || !top.lat || !top.lon) {
        continue;
      }

      const latitude = Number(top.lat);
      const longitude = Number(top.lon);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        continue;
      }

      const addr = top.address;
      const center: GeocodedLocationCenter = {
        displayName: top.display_name ?? displayLabel,
        latitude,
        longitude,
        city: addr?.city ?? addr?.town ?? addr?.village,
        district:
          addr?.state_district ??
          addr?.county ??
          (normalized.district || undefined),
        area:
          addr?.suburb ??
          addr?.neighbourhood ??
          (normalized.particularLocation || undefined),
        pincode: addr?.postcode ?? (normalized.pincode || undefined),
        state: addr?.state,
      };

      setBoundedCache(geocodeCache, cacheKey, center);
      return { ok: true, center };
    } catch (error) {
      return {
        ok: false,
        status: 502,
        body: {
          error: "PROVIDER_UNAVAILABLE",
          message:
            error instanceof Error
              ? `OpenStreetMap geocoding unavailable: ${error.message}`
              : "OpenStreetMap geocoding service is currently unreachable.",
        },
      };
    }
  }

  return {
    ok: false,
    status: 404,
    body: {
      error: "LOCATION_NOT_FOUND",
      message: `Could not locate "${displayLabel}" on OpenStreetMap. Check spelling or broaden District / Particular Location.`,
    },
  };
}

function getOverpassTagSelectors(category: BusinessCategory): readonly string[] {
  switch (category) {
    case "Hotels & Restaurants":
      return [
        '["amenity"~"^(restaurant|cafe|fast_food|food_court|hotel)$"]',
        '["tourism"~"^(hotel|guest_house|hostel|motel)$"]',
      ];
    case "Supermarkets":
      return [
        '["shop"~"^(supermarket|convenience|department_store|greengrocer)$"]',
      ];
    case "Textile Shops":
      return ['["shop"~"^(clothes|fabric|tailor|boutique)$"]'];
    case "Medical Shops":
      return [
        '["amenity"="pharmacy"]',
        '["shop"~"^(chemist|medical_supply)$"]',
      ];
    case "Hospitals":
      return ['["amenity"~"^(hospital|clinic|doctors)$"]', '["healthcare"]'];
    case "Schools & Colleges":
      return ['["amenity"~"^(school|college|university|kindergarten)$"]'];
    case "Automobile Shops":
      return [
        '["shop"~"^(car|car_repair|car_parts|motorcycle|tyres)$"]',
        '["amenity"="car_wash"]',
      ];
    case "Beauty Parlours":
      return ['["shop"~"^(beauty|hairdresser|cosmetics|massage)$"]'];
    case "Electronics Shops":
      return [
        '["shop"~"^(electronics|mobile_phone|computer|appliance|hifi)$"]',
      ];
    case "Other Businesses":
      return ['["shop"]', '["office"]'];
  }
}

function getNominatimCategoryTerms(category: BusinessCategory): readonly string[] {
  switch (category) {
    case "Hotels & Restaurants":
      return ["restaurant", "hotel"];
    case "Supermarkets":
      return ["supermarket"];
    case "Textile Shops":
      return ["clothes", "textile"];
    case "Medical Shops":
      return ["pharmacy"];
    case "Hospitals":
      return ["hospital", "clinic"];
    case "Schools & Colleges":
      return ["school", "college"];
    case "Automobile Shops":
      return ["car repair", "motors"];
    case "Beauty Parlours":
      return ["beauty salon"];
    case "Electronics Shops":
      return ["electronics", "mobile"];
    case "Other Businesses":
      return ["shop"];
  }
}

interface OverpassElement {
  readonly type?: "node" | "way" | "relation";
  readonly id?: number;
  readonly lat?: number;
  readonly lon?: number;
  readonly center?: { readonly lat?: number; readonly lon?: number };
  readonly tags?: Readonly<Record<string, string>>;
}

interface OverpassResponsePayload {
  readonly elements?: readonly OverpassElement[];
}

function formatOsmAddress(tags: Readonly<Record<string, string>>): string {
  const fullTag = tags["addr:full"]?.trim();
  if (fullTag) {
    return fullTag;
  }

  const streetPart = [tags["addr:housenumber"], tags["addr:street"]]
    .filter(Boolean)
    .join(" ")
    .trim();

  const parts = [
    streetPart,
    tags["addr:suburb"] ?? tags["addr:neighbourhood"],
    tags["addr:city"] ?? tags["addr:town"] ?? tags["addr:village"],
    tags["addr:district"] ?? tags["addr:county"],
    tags["addr:state"],
    tags["addr:postcode"],
  ]
    .map((item) => item?.trim())
    .filter((item): item is string => Boolean(item));

  return Array.from(new Set(parts)).join(", ");
}

function extractOsmContactTags(tags: Readonly<Record<string, string>>) {
  const rawPhoneCandidates = [
    tags.phone,
    tags["contact:phone"],
    tags["contact:mobile"],
    tags.mobile,
    tags["phone:mobile"],
    tags.telephone,
    tags.tel,
    tags["contact:whatsapp"],
  ]
    .flatMap((entry) => (entry ? entry.split(/[;|]/) : []))
    .map((entry) => entry.trim())
    .filter((entry) => entry.length >= 6);

  const uniquePhones = Array.from(new Set(rawPhoneCandidates));
  const phone = uniquePhones[0];
  const secondaryPhone = uniquePhones[1];

  const email =
    tags.email?.trim() || tags["contact:email"]?.trim() || undefined;

  const websiteUri = sanitizeHttpUrl(
    tags.website ??
      tags["contact:website"] ??
      tags.url ??
      tags["contact:instagram"] ??
      tags["contact:facebook"],
  );

  const operator =
    tags.operator?.trim() || tags.brand?.trim() || undefined;

  return { phone, secondaryPhone, email, websiteUri, operator };
}

function scoreContactCompleteness(item: DiscoveredBusinessSummary): number {
  let score = 0;
  if (item.phone) score += 8;
  if (item.secondaryPhone) score += 2;
  if (item.email) score += 4;
  if (item.websiteUri) score += 3;
  if (item.formattedAddress) score += 2;
  if (item.openingHoursText) score += 1;
  return score;
}

function mapOverpassElement(
  el: OverpassElement,
  fallbackCategory: string,
): DiscoveredBusinessDetails | null {
  if (!el.type || el.id === undefined || !el.tags) {
    return null;
  }
  const businessName = (el.tags.name ?? el.tags["name:en"] ?? "").trim();
  if (!businessName) {
    return null;
  }

  const lat = el.lat ?? el.center?.lat;
  const lon = el.lon ?? el.center?.lon;
  if (typeof lat !== "number" || typeof lon !== "number") {
    return null;
  }

  const contact = extractOsmContactTags(el.tags);
  const openingHoursText = el.tags.opening_hours?.trim() || undefined;
  const rawCategoryTag =
    el.tags.shop ??
    el.tags.amenity ??
    el.tags.tourism ??
    el.tags.healthcare ??
    el.tags.office ??
    el.tags.craft;

  const starsNum = el.tags.stars ? Number(el.tags.stars) : NaN;
  const rating =
    Number.isFinite(starsNum) && starsNum >= 1 && starsNum <= 5
      ? starsNum
      : undefined;

  const businessId = `osm:${el.type}:${el.id}`;

  return {
    businessId,
    provider: "openstreetmap_overpass",
    providerLabel: "OpenStreetMap Overpass",
    businessName,
    category: fallbackCategory,
    formattedAddress: formatOsmAddress(el.tags),
    location: { latitude: lat, longitude: lon },
    phone: contact.phone,
    secondaryPhone: contact.secondaryPhone,
    email: contact.email,
    websiteUri: contact.websiteUri,
    rating,
    openingHoursText,
    openingHoursLines: openingHoursText
      ? openingHoursText
          .split(";")
          .map((part) => part.trim())
          .filter(Boolean)
      : undefined,
    osmUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`,
    city:
      el.tags["addr:city"] ?? el.tags["addr:town"] ?? el.tags["addr:village"],
    district: el.tags["addr:district"] ?? el.tags["addr:county"],
    area: el.tags["addr:suburb"] ?? el.tags["addr:neighbourhood"],
    pincode: el.tags["addr:postcode"],
    state: el.tags["addr:state"],
    rawCategoryTag,
    operator: contact.operator,
  };
}

async function fetchOverpassJson(query: string): Promise<
  | { readonly ok: true; readonly data: OverpassResponsePayload }
  | {
      readonly ok: false;
      readonly status: number;
      readonly body: DiscoveryApiErrorResponse;
    }
> {
  let lastErrorMessage = "Overpass API request failed.";
  let lastStatus = 502;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": getOsmUserAgent(),
        },
        body: new URLSearchParams({ data: query }).toString(),
        signal: AbortSignal.timeout(6500),
      });

      if (response.status === 429) {
        lastStatus = 429;
        lastErrorMessage =
          "OpenStreetMap Overpass API rate limit reached. Please retry in a few seconds.";
        continue;
      }

      if (!response.ok) {
        lastStatus = 502;
        lastErrorMessage = `OpenStreetMap Overpass returned HTTP ${response.status}.`;
        continue;
      }

      const data = (await response.json()) as OverpassResponsePayload;
      return { ok: true, data };
    } catch (error) {
      lastStatus = 502;
      lastErrorMessage =
        error instanceof Error
          ? `OpenStreetMap Overpass unavailable: ${error.message}`
          : "OpenStreetMap Overpass request failed.";
    }
  }

  return {
    ok: false,
    status: lastStatus,
    body: {
      error:
        lastStatus === 429 ? "PROVIDER_RATE_LIMITED" : "PROVIDER_UNAVAILABLE",
      message: lastErrorMessage,
    },
  };
}

function mapNominatimPoiItem(
  item: NominatimItem,
  fallbackCategory: string,
): DiscoveredBusinessDetails | null {
  if (!item.osm_type || item.osm_id === undefined) {
    return null;
  }

  const businessName = (
    item.name ??
    item.display_name?.split(",")[0] ??
    ""
  ).trim();
  if (!businessName) {
    return null;
  }

  const lat = item.lat ? Number(item.lat) : NaN;
  const lon = item.lon ? Number(item.lon) : NaN;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return null;
  }

  const extra = item.extratags ?? {};
  const addr = item.address;
  const contact = extractOsmContactTags(extra);
  const openingHoursText = extra.opening_hours?.trim() || undefined;
  const starsNum = extra.stars ? Number(extra.stars) : NaN;
  const rating =
    Number.isFinite(starsNum) && starsNum >= 1 && starsNum <= 5
      ? starsNum
      : undefined;

  const streetPart = [addr?.house_number, addr?.road]
    .filter(Boolean)
    .join(" ")
    .trim();
  const addressParts = [
    streetPart,
    addr?.suburb ?? addr?.neighbourhood,
    addr?.city ?? addr?.town ?? addr?.village,
    addr?.state_district ?? addr?.county,
    addr?.state,
    addr?.postcode,
  ]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part));

  const formattedAddress =
    addressParts.length > 0
      ? Array.from(new Set(addressParts)).join(", ")
      : item.display_name?.trim() ?? "";

  const businessId = `osm:${item.osm_type}:${item.osm_id}`;

  return {
    businessId,
    provider: "openstreetmap_overpass",
    providerLabel: "OpenStreetMap Nominatim",
    businessName,
    category: fallbackCategory,
    formattedAddress,
    location: { latitude: lat, longitude: lon },
    phone: contact.phone,
    secondaryPhone: contact.secondaryPhone,
    email: contact.email,
    websiteUri: contact.websiteUri,
    rating,
    openingHoursText,
    openingHoursLines: openingHoursText
      ? openingHoursText
          .split(";")
          .map((part) => part.trim())
          .filter(Boolean)
      : undefined,
    osmUrl: `https://www.openstreetmap.org/${item.osm_type}/${item.osm_id}`,
    city: addr?.city ?? addr?.town ?? addr?.village,
    district: addr?.state_district ?? addr?.county,
    area: addr?.suburb ?? addr?.neighbourhood,
    pincode: addr?.postcode,
    state: addr?.state,
    rawCategoryTag: item.type ?? item.class,
    operator: contact.operator,
  };
}

async function searchBusinessesViaNominatimFallback(input: {
  readonly center: GeocodedLocationCenter;
  readonly category: BusinessCategory;
  readonly keyword?: string;
}): Promise<
  | {
      readonly ok: true;
      readonly businesses: readonly DiscoveredBusinessSummary[];
      readonly providerLabel: string;
    }
  | {
      readonly ok: false;
      readonly status: number;
      readonly body: DiscoveryApiErrorResponse;
    }
> {
  const latPad = 0.055;
  const lonPad = 0.055;
  const west = (input.center.longitude - lonPad).toFixed(5);
  const north = (input.center.latitude + latPad).toFixed(5);
  const east = (input.center.longitude + lonPad).toFixed(5);
  const south = (input.center.latitude - latPad).toFixed(5);
  const viewbox = `${west},${north},${east},${south}`;

  const keywordTerm = input.keyword?.trim();
  const baseTerms = keywordTerm
    ? [keywordTerm]
    : getNominatimCategoryTerms(input.category);

  const seen = new Set<string>();
  const businesses: DiscoveredBusinessDetails[] = [];
  let hadHttpSuccess = false;
  let lastErrorMessage =
    "OpenStreetMap search services are temporarily unavailable. Please retry in a few seconds.";

  for (const term of baseTerms) {
    if (businesses.length >= 12) {
      break;
    }
    await waitForNominatimSlot();

    const url = new URL(NOMINATIM_SEARCH_ENDPOINT);
    url.searchParams.set("q", term);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("extratags", "1");
    url.searchParams.set("viewbox", viewbox);
    url.searchParams.set("bounded", "1");
    url.searchParams.set("limit", "20");

    try {
      const response = await fetch(url.toString(), {
        method: "GET",
        headers: {
          "User-Agent": getOsmUserAgent(),
          Accept: "application/json",
          "Accept-Language": "en",
        },
        signal: AbortSignal.timeout(9000),
      });

      if (!response.ok) {
        lastErrorMessage = `OpenStreetMap fallback returned HTTP ${response.status}.`;
        continue;
      }

      hadHttpSuccess = true;
      const items = (await response.json()) as readonly NominatimItem[];
      for (const item of items) {
        const mapped = mapNominatimPoiItem(item, input.category);
        if (!mapped || seen.has(mapped.businessId)) {
          continue;
        }
        seen.add(mapped.businessId);
        setBoundedCache(detailsCache, mapped.businessId, mapped);
        businesses.push(mapped);
      }
    } catch (error) {
      lastErrorMessage =
        error instanceof Error
          ? `OpenStreetMap Nominatim unavailable: ${error.message}`
          : lastErrorMessage;
    }
  }

  if (!hadHttpSuccess) {
    return {
      ok: false,
      status: 502,
      body: {
        error: "PROVIDER_UNAVAILABLE",
        message: lastErrorMessage,
      },
    };
  }

  const ranked = [...businesses]
    .sort((a, b) => scoreContactCompleteness(b) - scoreContactCompleteness(a))
    .slice(0, 25);

  return {
    ok: true,
    businesses: ranked,
    providerLabel: "OpenStreetMap Nominatim",
  };
}

export async function searchBusinessesViaOverpass(input: {
  readonly center: GeocodedLocationCenter;
  readonly category: BusinessCategory;
  readonly keyword?: string;
}): Promise<
  | {
      readonly ok: true;
      readonly businesses: readonly DiscoveredBusinessSummary[];
      readonly providerLabel: string;
    }
  | {
      readonly ok: false;
      readonly status: number;
      readonly body: DiscoveryApiErrorResponse;
    }
> {
  const cacheKey = `${input.center.latitude.toFixed(4)}|${input.center.longitude.toFixed(4)}|${input.category}|${input.keyword?.trim().toLowerCase() ?? ""}`;
  const cached = getCachedValue(searchCache, cacheKey);
  if (cached) {
    return { ok: true, ...cached };
  }

  const selectors = getOverpassTagSelectors(input.category);
  const { latitude, longitude } = input.center;
  const statements = selectors
    .map(
      (selector) =>
        `nwr["name"]${selector}(around:3500,${latitude},${longitude});`,
    )
    .join("\n");

  const query = `[out:json][timeout:6][maxsize:2097152];\n(\n${statements}\n);\nout center 80;`;
  const result = await fetchOverpassJson(query);

  if (!result.ok) {
    const fallback = await searchBusinessesViaNominatimFallback(input);
    if (fallback.ok) {
      setBoundedCache(searchCache, cacheKey, {
        businesses: fallback.businesses,
        providerLabel: fallback.providerLabel,
      });
    }
    return fallback;
  }

  const normalizedKeyword = input.keyword?.trim().toLowerCase() ?? "";
  const seen = new Set<string>();
  const candidates: DiscoveredBusinessDetails[] = [];

  for (const el of result.data.elements ?? []) {
    const mapped = mapOverpassElement(el, input.category);
    if (!mapped || seen.has(mapped.businessId)) {
      continue;
    }
    if (normalizedKeyword) {
      const haystack = [
        mapped.businessName,
        mapped.formattedAddress,
        mapped.rawCategoryTag,
        mapped.operator,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(normalizedKeyword)) {
        continue;
      }
    }
    seen.add(mapped.businessId);
    setBoundedCache(detailsCache, mapped.businessId, mapped);
    candidates.push(mapped);
  }

  const businesses = [...candidates]
    .sort((a, b) => scoreContactCompleteness(b) - scoreContactCompleteness(a))
    .slice(0, 25);

  if (businesses.length === 0) {
    const fallback = await searchBusinessesViaNominatimFallback(input);
    if (fallback.ok && fallback.businesses.length > 0) {
      setBoundedCache(searchCache, cacheKey, {
        businesses: fallback.businesses,
        providerLabel: fallback.providerLabel,
      });
      return fallback;
    }
  }

  const finalPayload = {
    businesses,
    providerLabel: "OpenStreetMap Overpass",
  };
  setBoundedCache(searchCache, cacheKey, finalPayload);
  return { ok: true, ...finalPayload };
}

const enrichedOsmIds = new Set<string>();

async function enrichWithOsmElementTags(
  elementType: string,
  rawId: string,
  base: DiscoveredBusinessDetails,
): Promise<DiscoveredBusinessDetails> {
  if (enrichedOsmIds.has(base.businessId)) {
    return base;
  }
  enrichedOsmIds.add(base.businessId);
  if (enrichedOsmIds.size > 200) {
    enrichedOsmIds.clear();
  }

  try {
    const res = await fetch(
      `https://api.openstreetmap.org/api/0.6/${elementType}/${rawId}.json`,
      {
        method: "GET",
        headers: {
          "User-Agent": getOsmUserAgent(),
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(3500),
      },
    );
    if (!res.ok) {
      return base;
    }
    const payload = (await res.json()) as OverpassResponsePayload;
    const rawTags = payload.elements?.[0]?.tags;
    if (!rawTags) {
      return base;
    }

    const contact = extractOsmContactTags(rawTags);
    const openingHoursText =
      base.openingHoursText ?? (rawTags.opening_hours?.trim() || undefined);
    const rawAddress = formatOsmAddress(rawTags);

    const enriched: DiscoveredBusinessDetails = {
      ...base,
      phone: base.phone ?? contact.phone,
      secondaryPhone: base.secondaryPhone ?? contact.secondaryPhone,
      email: base.email ?? contact.email,
      websiteUri: base.websiteUri ?? contact.websiteUri,
      operator: base.operator ?? contact.operator,
      formattedAddress: base.formattedAddress || rawAddress,
      openingHoursText,
      openingHoursLines: openingHoursText
        ? openingHoursText
            .split(";")
            .map((part) => part.trim())
            .filter(Boolean)
        : base.openingHoursLines,
      pincode: base.pincode ?? rawTags["addr:postcode"],
      city:
        base.city ??
        rawTags["addr:city"] ??
        rawTags["addr:town"] ??
        rawTags["addr:village"],
      district:
        base.district ?? rawTags["addr:district"] ?? rawTags["addr:county"],
      area:
        base.area ?? rawTags["addr:suburb"] ?? rawTags["addr:neighbourhood"],
      state: base.state ?? rawTags["addr:state"],
    };
    setBoundedCache(detailsCache, base.businessId, enriched);
    return enriched;
  } catch {
    return base;
  }
}

export async function getOsmBusinessDetails(businessId: string): Promise<
  | {
      readonly ok: true;
      readonly business: DiscoveredBusinessDetails;
    }
  | {
      readonly ok: false;
      readonly status: number;
      readonly body: DiscoveryApiErrorResponse;
    }
> {
  const match = /^osm:(node|way|relation):(\d+)$/.exec(businessId);
  if (!match) {
    return {
      ok: false,
      status: 400,
      body: {
        error: "INVALID_REQUEST",
        message: "Invalid OpenStreetMap business identifier.",
      },
    };
  }

  const [, elementType, rawId] = match;
  if (!elementType || !rawId) {
    return {
      ok: false,
      status: 400,
      body: {
        error: "INVALID_REQUEST",
        message: "Malformed business identifier.",
      },
    };
  }

  const cached = getCachedValue(detailsCache, businessId);
  if (cached) {
    if (!cached.phone || !cached.email || !cached.websiteUri) {
      const enriched = await enrichWithOsmElementTags(
        elementType,
        rawId,
        cached,
      );
      return { ok: true, business: enriched };
    }
    return { ok: true, business: cached };
  }

  // Fast lookup via Nominatim first (~500ms) before falling back to Overpass
  const osmPrefix =
    elementType === "node" ? "N" : elementType === "way" ? "W" : "R";
  try {
    await waitForNominatimSlot();
    const lookupUrl = new URL(NOMINATIM_LOOKUP_ENDPOINT);
    lookupUrl.searchParams.set("osm_ids", `${osmPrefix}${rawId}`);
    lookupUrl.searchParams.set("format", "jsonv2");
    lookupUrl.searchParams.set("addressdetails", "1");
    lookupUrl.searchParams.set("extratags", "1");

    const lookupRes = await fetch(lookupUrl.toString(), {
      method: "GET",
      headers: {
        "User-Agent": getOsmUserAgent(),
        Accept: "application/json",
        "Accept-Language": "en",
      },
      signal: AbortSignal.timeout(8000),
    });

    if (lookupRes.ok) {
      const lookupItems = (await lookupRes.json()) as readonly NominatimItem[];
      const firstLookup = lookupItems[0];
      const mappedLookup = firstLookup
        ? mapNominatimPoiItem(firstLookup, "Other Businesses")
        : null;
      if (mappedLookup) {
        const enriched = await enrichWithOsmElementTags(
          elementType,
          rawId,
          mappedLookup,
        );
        setBoundedCache(detailsCache, businessId, enriched);
        return { ok: true, business: enriched };
      }
    }
  } catch {
    // Fall through to Overpass lookup
  }

  const query = `[out:json][timeout:6];\n${elementType}(${rawId});\nout center tags;`;
  const result = await fetchOverpassJson(query);
  if (!result.ok) {
    return result;
  }

  const first = result.data.elements?.[0];
  const mapped = first ? mapOverpassElement(first, "Other Businesses") : null;
  if (!mapped) {
    return {
      ok: false,
      status: 404,
      body: {
        error: "NOT_FOUND",
        message: "Business details were not found in OpenStreetMap.",
      },
    };
  }

  setBoundedCache(detailsCache, businessId, mapped);
  return { ok: true, business: mapped };
}

function getGeoapifyCategories(category: BusinessCategory): string {
  switch (category) {
    case "Hotels & Restaurants":
      return "catering.restaurant,catering.cafe,catering.fast_food,accommodation.hotel";
    case "Supermarkets":
      return "commercial.supermarket,commercial.food_and_drink";
    case "Textile Shops":
      return "commercial.clothing";
    case "Medical Shops":
      return "healthcare.pharmacy";
    case "Hospitals":
      return "healthcare.hospital,healthcare.clinic_or_praxis";
    case "Schools & Colleges":
      return "education.school,education.college,education.university";
    case "Automobile Shops":
      return "service.vehicle";
    case "Beauty Parlours":
      return "service.beauty";
    case "Electronics Shops":
      return "commercial.elektronics";
    case "Other Businesses":
      return "commercial,service,office";
  }
}

interface GeoapifyFeature {
  readonly properties?: {
    readonly place_id?: string;
    readonly name?: string;
    readonly formatted?: string;
    readonly lat?: number;
    readonly lon?: number;
    readonly city?: string;
    readonly county?: string;
    readonly suburb?: string;
    readonly postcode?: string;
    readonly state?: string;
    readonly website?: string;
    readonly contact?: {
      readonly phone?: string;
      readonly email?: string;
    };
    readonly datasource?: {
      readonly raw?: Readonly<Record<string, unknown>>;
    };
  };
}

interface GeoapifyCollection {
  readonly features?: readonly GeoapifyFeature[];
}

function mapGeoapifyFeature(
  feature: GeoapifyFeature,
  fallbackCategory: string,
): DiscoveredBusinessDetails | null {
  const props = feature.properties;
  if (
    !props?.place_id ||
    !props.name ||
    typeof props.lat !== "number" ||
    typeof props.lon !== "number"
  ) {
    return null;
  }

  const rawRecord: Record<string, string> = {};
  if (props.datasource?.raw) {
    for (const [k, v] of Object.entries(props.datasource.raw)) {
      if (typeof v === "string") {
        rawRecord[k] = v;
      }
    }
  }
  const contact = extractOsmContactTags(rawRecord);
  const rawPhone = props.contact?.phone?.trim() || contact.phone;
  const rawEmail = props.contact?.email?.trim() || contact.email;
  const rawWebsite =
    sanitizeHttpUrl(props.website) ?? contact.websiteUri;
  const openingHoursText =
    typeof rawRecord.opening_hours === "string"
      ? rawRecord.opening_hours
      : undefined;

  const businessId = `geoapify:${props.place_id}`;
  return {
    businessId,
    provider: "geoapify_places",
    providerLabel: "Geoapify Places",
    businessName: props.name,
    category: fallbackCategory,
    formattedAddress: props.formatted ?? "",
    location: { latitude: props.lat, longitude: props.lon },
    phone: rawPhone,
    secondaryPhone: contact.secondaryPhone,
    email: rawEmail,
    websiteUri: rawWebsite,
    openingHoursText,
    openingHoursLines: openingHoursText
      ? openingHoursText
          .split(";")
          .map((item) => item.trim())
          .filter(Boolean)
      : undefined,
    city: props.city,
    district: props.county,
    area: props.suburb,
    pincode: props.postcode,
    state: props.state,
    operator: contact.operator,
  };
}

export async function searchBusinessesViaGeoapify(input: {
  readonly apiKey: string;
  readonly center: GeocodedLocationCenter;
  readonly category: BusinessCategory;
  readonly keyword?: string;
}): Promise<
  | {
      readonly ok: true;
      readonly businesses: readonly DiscoveredBusinessSummary[];
    }
  | {
      readonly ok: false;
      readonly status: number;
      readonly body: DiscoveryApiErrorResponse;
    }
> {
  const url = new URL(GEOAPIFY_PLACES_ENDPOINT);
  url.searchParams.set("categories", getGeoapifyCategories(input.category));
  url.searchParams.set(
    "filter",
    `circle:${input.center.longitude},${input.center.latitude},5000`,
  );
  if (input.keyword?.trim()) {
    url.searchParams.set("name", input.keyword.trim());
  }
  url.searchParams.set("limit", "25");
  url.searchParams.set("apiKey", input.apiKey);

  try {
    const response = await fetch(url.toString(), {
      method: "GET",
      signal: AbortSignal.timeout(12000),
    });

    if (response.status === 429) {
      return {
        ok: false,
        status: 429,
        body: {
          error: "PROVIDER_RATE_LIMITED",
          message:
            "Geoapify Places API rate limit reached. Please retry shortly.",
        },
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        status: 502,
        body: {
          error: "PROVIDER_UNAVAILABLE",
          message: `Geoapify Places returned HTTP ${response.status}.`,
        },
      };
    }

    const payload = (await response.json()) as GeoapifyCollection;
    const businesses: DiscoveredBusinessDetails[] = [];

    for (const feature of payload.features ?? []) {
      const mapped = mapGeoapifyFeature(feature, input.category);
      if (!mapped) {
        continue;
      }
      setBoundedCache(detailsCache, mapped.businessId, mapped);
      businesses.push(mapped);
    }

    return { ok: true, businesses };
  } catch (error) {
    return {
      ok: false,
      status: 502,
      body: {
        error: "PROVIDER_UNAVAILABLE",
        message:
          error instanceof Error
            ? `Geoapify Places unavailable: ${error.message}`
            : "Geoapify Places request failed.",
      },
    };
  }
}

export async function getGeoapifyBusinessDetails(
  businessId: string,
  apiKey: string,
): Promise<
  | { readonly ok: true; readonly business: DiscoveredBusinessDetails }
  | {
      readonly ok: false;
      readonly status: number;
      readonly body: DiscoveryApiErrorResponse;
    }
> {
  const cached = getCachedValue(detailsCache, businessId);
  if (cached) {
    return { ok: true, business: cached };
  }

  const rawId = businessId.slice("geoapify:".length);
  if (!rawId) {
    return {
      ok: false,
      status: 400,
      body: { error: "INVALID_REQUEST", message: "Invalid Geoapify place ID." },
    };
  }

  const url = new URL(GEOAPIFY_DETAILS_ENDPOINT);
  url.searchParams.set("id", rawId);
  url.searchParams.set("apiKey", apiKey);

  try {
    const response = await fetch(url.toString(), {
      method: "GET",
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      return {
        ok: false,
        status: 502,
        body: {
          error: "PROVIDER_UNAVAILABLE",
          message: `Geoapify details returned HTTP ${response.status}.`,
        },
      };
    }

    const payload = (await response.json()) as GeoapifyCollection;
    const first = payload.features?.[0];
    const mapped = first
      ? mapGeoapifyFeature(first, "Other Businesses")
      : null;

    if (!mapped) {
      return {
        ok: false,
        status: 404,
        body: {
          error: "NOT_FOUND",
          message: "Business details were not found.",
        },
      };
    }

    setBoundedCache(detailsCache, businessId, mapped);
    return { ok: true, business: mapped };
  } catch (error) {
    return {
      ok: false,
      status: 502,
      body: {
        error: "PROVIDER_UNAVAILABLE",
        message:
          error instanceof Error
            ? `Failed to fetch Geoapify details: ${error.message}`
            : "Failed to fetch Geoapify details.",
      },
    };
  }
}

