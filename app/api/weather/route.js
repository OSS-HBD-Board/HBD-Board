import { NextResponse } from "next/server";
import { latLonToGrid, getBaseDateTime, pickWeather } from "@/lib/weather";

export const dynamic = "force-dynamic";

const KMA_URL = "https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getUltraSrtFcst";
const DEFAULT_COORDS = { lat: 37.5665, lon: 126.978 };

async function callKma(serviceKey, nx, ny, hoursBack) {
  const { baseDate, baseTime } = getBaseDateTime(new Date(), hoursBack);
  const key = serviceKey.includes("%") ? serviceKey : encodeURIComponent(serviceKey);
  const url =
    `${KMA_URL}?serviceKey=${key}&pageNo=1&numOfRows=60&dataType=JSON` +
    `&base_date=${baseDate}&base_time=${baseTime}&nx=${nx}&ny=${ny}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, { signal: controller.signal, cache: "no-store" });
    const text = await res.text();
    // On a bad key KMA answers with XML/plain text even if JSON was requested
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      return { ok: false, reason: "bad_response" };
    }
    const header = json?.response?.header;
    if (header?.resultCode !== "00") {
      return { ok: false, reason: `kma_${header?.resultCode ?? "unknown"}` };
    }
    return { ok: true, items: json.response.body?.items?.item ?? [] };
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(request) {
  const serviceKey = process.env.KMA_SERVICE_KEY;
  if (!serviceKey) {
    // Not configured (e.g. env var missing on Vercel): the UI just hides the weather
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const lat = Number(searchParams.get("lat") ?? DEFAULT_COORDS.lat);
  const lon = Number(searchParams.get("lon") ?? DEFAULT_COORDS.lon);
  const valid = Number.isFinite(lat) && Number.isFinite(lon) && lat >= 33 && lat <= 39 && lon >= 124 && lon <= 132;
  const { nx, ny } = latLonToGrid(valid ? lat : DEFAULT_COORDS.lat, valid ? lon : DEFAULT_COORDS.lon);

  try {
    let result = await callKma(serviceKey, nx, ny, 0);
    if (!result.ok && result.reason === "kma_03") result = await callKma(serviceKey, nx, ny, 1);
    if (!result.ok) {
      console.error("KMA weather failed:", result.reason);
      return NextResponse.json({ error: result.reason }, { status: 502 });
    }

    const weather = pickWeather(result.items);
    if (!weather) return NextResponse.json({ error: "no_weather" }, { status: 502 });

    return NextResponse.json(weather, {
      headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=300" },
    });
  } catch (e) {
    console.error("KMA weather error:", e?.name);
    return NextResponse.json({ error: "upstream_error" }, { status: 502 });
  }
}