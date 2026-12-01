import { NextResponse, type NextRequest } from "next/server";
import {
  getGeoapifyBusinessDetails,
  getOsmBusinessDetails,
  getServerGeoapifyKey,
} from "../_lib/osm-discovery";

const BUSINESS_ID_PATTERN =
  /^(osm:(node|way|relation):\d+|geoapify:[A-Za-z0-9_=-]{4,220})$/;

export async function GET(request: NextRequest) {
  const businessId =
    request.nextUrl.searchParams.get("businessId")?.trim() ?? "";

  if (!businessId || !BUSINESS_ID_PATTERN.test(businessId)) {
    return NextResponse.json(
      {
        error: "INVALID_REQUEST",
        message: "A valid provider business ID is required.",
      },
      { status: 400 },
    );
  }

  if (businessId.startsWith("geoapify:")) {
    const geoapifyKey = getServerGeoapifyKey();
    if (!geoapifyKey) {
      return NextResponse.json(
        {
          error: "PROVIDER_UNAVAILABLE",
          message: "Geoapify API key is not configured on the server.",
        },
        { status: 503 },
      );
    }

    const result = await getGeoapifyBusinessDetails(businessId, geoapifyKey);
    if (!result.ok) {
      return NextResponse.json(result.body, { status: result.status });
    }
    return NextResponse.json({
      business: result.business,
      provider: "geoapify_places" as const,
      providerLabel: "Geoapify Places",
    });
  }

  const osmResult = await getOsmBusinessDetails(businessId);
  if (!osmResult.ok) {
    return NextResponse.json(osmResult.body, { status: osmResult.status });
  }

  return NextResponse.json({
    business: osmResult.business,
    provider: "openstreetmap_overpass" as const,
    providerLabel: "OpenStreetMap Overpass",
  });
}
