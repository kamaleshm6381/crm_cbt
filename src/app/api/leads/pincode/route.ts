import { NextResponse, type NextRequest } from "next/server";

interface PincodeLookupResult {
  readonly pincode: string;
  readonly district: string;
  readonly town: string;
  readonly area: string;
  readonly state: string;
  readonly areas: readonly string[];
  readonly googleMapsUrl: string;
  readonly source: "india_post" | "nominatim" | "local_directory";
}

const LOCAL_PINCODE_DIRECTORY: Readonly<
  Record<
    string,
    {
      readonly district: string;
      readonly town: string;
      readonly area: string;
      readonly state: string;
      readonly areas?: readonly string[];
    }
  >
> = {
  "641002": {
    district: "Coimbatore",
    town: "Coimbatore",
    area: "RS Puram",
    state: "Tamil Nadu",
    areas: ["RS Puram", "Cowley Brown Road", "DB Road"],
  },
  "641001": {
    district: "Coimbatore",
    town: "Coimbatore",
    area: "Town Hall",
    state: "Tamil Nadu",
    areas: ["Town Hall", "Oppanakara Street", "Ukkadam"],
  },
  "641012": {
    district: "Coimbatore",
    town: "Coimbatore",
    area: "Gandhipuram",
    state: "Tamil Nadu",
    areas: ["Gandhipuram", "Cross Cut Road", "100 Feet Road"],
  },
  "682024": {
    district: "Ernakulam",
    town: "Kochi",
    area: "Edappally",
    state: "Kerala",
    areas: ["Edappally", "Edappally Toll", "Changampuzha Nagar"],
  },
  "682003": {
    district: "Ernakulam",
    town: "Kochi",
    area: "Willingdon Island",
    state: "Kerala",
  },
  "600020": {
    district: "Chennai",
    town: "Chennai",
    area: "Adyar",
    state: "Tamil Nadu",
    areas: ["Adyar", "Gandhi Nagar", "Indira Nagar"],
  },
  "600001": {
    district: "Chennai",
    town: "Chennai",
    area: "George Town",
    state: "Tamil Nadu",
    areas: ["George Town", "Parrys Corner", "Broadway"],
  },
  "625001": {
    district: "Madurai",
    town: "Madurai",
    area: "West Masi Street",
    state: "Tamil Nadu",
    areas: ["West Masi Street", "Madurai Main", "Periyar"],
  },
  "620018": {
    district: "Tiruchirappalli",
    town: "Tiruchirappalli",
    area: "Thillai Nagar",
    state: "Tamil Nadu",
    areas: ["Thillai Nagar", "Woraiyur", "Tennur"],
  },
  "611001": {
    district: "Nagapattinam",
    town: "Nagapattinam",
    area: "Neela South Street",
    state: "Tamil Nadu",
  },
  "500081": {
    district: "Hyderabad",
    town: "Hyderabad",
    area: "Madhapur",
    state: "Telangana",
    areas: ["Madhapur", "HITEC City", "Kavuri Hills"],
  },
  "560038": {
    district: "Bengaluru Urban",
    town: "Bengaluru",
    area: "Indiranagar",
    state: "Karnataka",
    areas: ["Indiranagar", "HAL 2nd Stage", "Domlur"],
  },
  "560001": {
    district: "Bengaluru Urban",
    town: "Bengaluru",
    area: "MG Road",
    state: "Karnataka",
  },
  "411026": {
    district: "Pune",
    town: "Pimpri-Chinchwad",
    area: "Bhosari MIDC",
    state: "Maharashtra",
  },
  "410501": {
    district: "Pune",
    town: "Pimpri-Chinchwad",
    area: "Chakan MIDC",
    state: "Maharashtra",
  },
  "382330": {
    district: "Ahmedabad",
    town: "Ahmedabad",
    area: "Naroda GIDC",
    state: "Gujarat",
  },
  "395006": {
    district: "Surat",
    town: "Surat",
    area: "Varachha",
    state: "Gujarat",
  },
  "452010": {
    district: "Indore",
    town: "Indore",
    area: "Vijay Nagar",
    state: "Madhya Pradesh",
  },
  "302001": {
    district: "Jaipur",
    town: "Jaipur",
    area: "MI Road",
    state: "Rajasthan",
  },
  "110001": {
    district: "New Delhi",
    town: "New Delhi",
    area: "Connaught Place",
    state: "Delhi",
  },
  "400001": {
    district: "Mumbai",
    town: "Mumbai",
    area: "Fort",
    state: "Maharashtra",
  },
  "700001": {
    district: "Kolkata",
    town: "Kolkata",
    area: "BBD Bagh",
    state: "West Bengal",
  },
};

function buildGoogleMapsSearchUrl(params: {
  readonly area: string;
  readonly town: string;
  readonly district: string;
  readonly pincode: string;
}): string {
  const query = [params.area, params.town, params.district, params.pincode]
    .filter(Boolean)
    .join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

async function fetchIndiaPostPincode(
  pincode: string,
): Promise<PincodeLookupResult | null> {
  if (!/^\d{6}$/.test(pincode)) {
    return null;
  }

  try {
    const res = await fetch(
      `https://api.postalpincode.in/pincode/${encodeURIComponent(pincode)}`,
      {
        signal: AbortSignal.timeout(4500),
        headers: { Accept: "application/json" },
      },
    );
    if (!res.ok) {
      return null;
    }

    const payload = (await res.json()) as Array<{
      readonly Status?: string;
      readonly PostOffice?: ReadonlyArray<{
        readonly Name?: string;
        readonly Block?: string;
        readonly Division?: string;
        readonly District?: string;
        readonly State?: string;
      }> | null;
    }>;

    const first = payload?.[0];
    const offices = first?.PostOffice;
    if (first?.Status !== "Success" || !offices || offices.length === 0) {
      return null;
    }

    const primary = offices[0]!;
    const district = primary.District?.trim() || "";
    const state = primary.State?.trim() || "";
    const blockRaw = primary.Block?.trim();
    const town =
      blockRaw && blockRaw.toLowerCase() !== "na"
        ? blockRaw
        : district || primary.Division?.trim() || "";

    const areas = Array.from(
      new Set(
        offices
          .map((o) => o.Name?.trim())
          .filter((name): name is string => Boolean(name)),
      ),
    );
    const area = areas[0] ?? town;

    if (!district || !town || !area) {
      return null;
    }

    return {
      pincode,
      district,
      town,
      area,
      state,
      areas,
      googleMapsUrl: buildGoogleMapsSearchUrl({ area, town, district, pincode }),
      source: "india_post",
    };
  } catch {
    return null;
  }
}

async function fetchNominatimPincode(
  pincode: string,
): Promise<PincodeLookupResult | null> {
  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("postalcode", pincode);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("limit", "3");
    if (/^\d{6}$/.test(pincode)) {
      url.searchParams.set("countrycodes", "in");
    }

    const res = await fetch(url.toString(), {
      signal: AbortSignal.timeout(4500),
      headers: {
        Accept: "application/json",
        "User-Agent": "CodeBazaCRM-PincodeLookup/1.0",
      },
    });
    if (!res.ok) {
      return null;
    }

    const items = (await res.json()) as Array<{
      readonly address?: {
        readonly suburb?: string;
        readonly neighbourhood?: string;
        readonly town?: string;
        readonly city?: string;
        readonly village?: string;
        readonly state_district?: string;
        readonly county?: string;
        readonly state?: string;
      };
    }>;

    const first = items?.[0];
    const addr = first?.address;
    if (!addr) {
      return null;
    }

    const district = (
      addr.state_district ||
      addr.county ||
      addr.city ||
      addr.town ||
      ""
    )
      .replace(/\s+District$/i, "")
      .trim();
    const town = (
      addr.city ||
      addr.town ||
      addr.village ||
      district
    ).trim();
    const area = (
      addr.suburb ||
      addr.neighbourhood ||
      addr.village ||
      town
    ).trim();
    const state = (addr.state || "").trim();

    if (!district && !town) {
      return null;
    }

    const areas = Array.from(
      new Set(
        items
          .map(
            (i) =>
              i.address?.suburb?.trim() ||
              i.address?.neighbourhood?.trim() ||
              i.address?.village?.trim(),
          )
          .filter((v): v is string => Boolean(v)),
      ),
    );

    return {
      pincode,
      district: district || town,
      town: town || district,
      area: area || town || district,
      state,
      areas: areas.length > 0 ? areas : [area || town],
      googleMapsUrl: buildGoogleMapsSearchUrl({
        area: area || town,
        town: town || district,
        district: district || town,
        pincode,
      }),
      source: "nominatim",
    };
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const pincode = request.nextUrl.searchParams.get("pincode")?.trim() ?? "";
  if (!/^[A-Za-z0-9\s-]{4,10}$/.test(pincode)) {
    return NextResponse.json(
      {
        error: "INVALID_PINCODE",
        message: "Enter a valid 6-digit PIN code (e.g. 641002).",
      },
      { status: 400 },
    );
  }

  const indiaPost = await fetchIndiaPostPincode(pincode);
  if (indiaPost) {
    return NextResponse.json(indiaPost);
  }

  const nominatim = await fetchNominatimPincode(pincode);
  if (nominatim) {
    return NextResponse.json(nominatim);
  }

  const localMatch = LOCAL_PINCODE_DIRECTORY[pincode];
  if (localMatch) {
    return NextResponse.json({
      pincode,
      district: localMatch.district,
      town: localMatch.town,
      area: localMatch.area,
      state: localMatch.state,
      areas: localMatch.areas ?? [localMatch.area],
      googleMapsUrl: buildGoogleMapsSearchUrl({
        area: localMatch.area,
        town: localMatch.town,
        district: localMatch.district,
        pincode,
      }),
      source: "local_directory",
    } satisfies PincodeLookupResult);
  }

  return NextResponse.json(
    {
      error: "PINCODE_NOT_FOUND",
      message: `No location found for PIN code "${pincode}". Enter District, Town, and Area manually.`,
    },
    { status: 404 },
  );
}
