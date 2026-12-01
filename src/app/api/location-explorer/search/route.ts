import { NextResponse, type NextRequest } from "next/server";
import { locationSearchSchema } from "@/features/location-explorer/schemas/location-search.schema";
import {
  geocodeLocationWithNominatim,
  getServerGeoapifyKey,
  searchBusinessesViaGeoapify,
  searchBusinessesViaOverpass,
} from "../_lib/osm-discovery";

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "INVALID_REQUEST",
        message: "Invalid JSON request body.",
      },
      { status: 400 },
    );
  }

  const parsed = locationSearchSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "INVALID_REQUEST",
        message:
          parsed.error.issues[0]?.message ?? "Invalid search parameters.",
      },
      { status: 400 },
    );
  }

  const { district, pincode, particularLocation, category, keyword } =
    parsed.data;

  const locationSummary = Array.from(
    new Set([particularLocation, district, pincode].filter(Boolean)),
  ).join(", ");
  const queryText = [category, keyword, `in ${locationSummary}`]
    .filter(Boolean)
    .join(" ");

  const geocodeResult = await geocodeLocationWithNominatim({
    district,
    pincode,
    particularLocation,
  });
  if (!geocodeResult.ok) {
    return NextResponse.json(geocodeResult.body, {
      status: geocodeResult.status,
    });
  }

  const geoapifyKey = getServerGeoapifyKey();
  if (geoapifyKey) {
    const geoResult = await searchBusinessesViaGeoapify({
      apiKey: geoapifyKey,
      center: geocodeResult.center,
      category,
      keyword,
    });
    if (geoResult.ok) {
      return NextResponse.json({
        businesses: geoResult.businesses,
        geocodedLocation: geocodeResult.center,
        queryText,
        provider: "geoapify_places" as const,
        providerLabel: "Geoapify Places",
      });
    }
    return NextResponse.json(geoResult.body, { status: geoResult.status });
  }

  const overpassResult = await searchBusinessesViaOverpass({
    center: geocodeResult.center,
    category,
    keyword,
  });

  if (!overpassResult.ok) {
    return NextResponse.json(overpassResult.body, {
      status: overpassResult.status,
    });
  }

  return NextResponse.json({
    businesses: overpassResult.businesses,
    geocodedLocation: geocodeResult.center,
    queryText,
    provider: "openstreetmap_overpass" as const,
    providerLabel: overpassResult.providerLabel,
  });
}
