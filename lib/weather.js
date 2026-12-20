const RE = 6371.00877;
const GRID = 5.0;
const SLAT1 = 30.0;
const SLAT2 = 60.0;
const OLON = 126.0;
const OLAT = 38.0;
const XO = 43;
const YO = 136;

export function latLonToGrid(lat, lon) {
  const DEGRAD = Math.PI / 180.0;
  const re = RE / GRID;
  const slat1 = SLAT1 * DEGRAD;
  const slat2 = SLAT2 * DEGRAD;
  const olon = OLON * DEGRAD;
  const olat = OLAT * DEGRAD;

  let sn = Math.tan(Math.PI * 0.25 + slat2 * 0.5) / Math.tan(Math.PI * 0.25 + slat1 * 0.5);
  sn = Math.log(Math.cos(slat1) / Math.cos(slat2)) / Math.log(sn);
  let sf = Math.tan(Math.PI * 0.25 + slat1 * 0.5);
  sf = (Math.pow(sf, sn) * Math.cos(slat1)) / sn;
  let ro = Math.tan(Math.PI * 0.25 + olat * 0.5);
  ro = (re * sf) / Math.pow(ro, sn);

  let ra = Math.tan(Math.PI * 0.25 + lat * DEGRAD * 0.5);
  ra = (re * sf) / Math.pow(ra, sn);
  let theta = lon * DEGRAD - olon;
  if (theta > Math.PI) theta -= 2.0 * Math.PI;
  if (theta < -Math.PI) theta += 2.0 * Math.PI;
  theta *= sn;

  return {
    nx: Math.floor(ra * Math.sin(theta) + XO + 0.5),
    ny: Math.floor(ro - ra * Math.cos(theta) + YO + 0.5),
  };
}

const pad = (n) => String(n).padStart(2, "0");

export function getBaseDateTime(now = new Date(), hoursBack = 0) {
  let t = new Date(now.getTime() + 9 * 3600 * 1000 - 20 * 60 * 1000); // KST - 20min
  if (t.getUTCMinutes() < 30) t = new Date(t.getTime() - 3600 * 1000);
  t = new Date(t.getTime() - hoursBack * 3600 * 1000);
  return {
    baseDate: `${t.getUTCFullYear()}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}`,
    baseTime: `${pad(t.getUTCHours())}30`,
  };
}

export function toWeather({ sky, pty, temp }) {
  const p = Number(pty);
  const s = Number(sky);
  let result = null;

  if (p === 1 || p === 5) result = { emoji: "🌧️", label: "비" };
  else if (p === 2 || p === 6) result = { emoji: "🌨️", label: "비 또는 눈" };
  else if (p === 3 || p === 7) result = { emoji: "❄️", label: "눈" };
  else if (s === 1) result = { emoji: "☀️", label: "맑음" };
  else if (s === 3) result = { emoji: "⛅", label: "구름 많음" };
  else if (s === 4) result = { emoji: "☁️", label: "흐림" };

  if (!result) return null;
  const t = Number(temp);
  return { ...result, temp: Number.isFinite(t) ? Math.round(t) : null };
}

export function pickWeather(items) {
  if (!Array.isArray(items) || items.length === 0) return null;
  const key = (i) => `${i.fcstDate}${i.fcstTime}`;
  const first = items.map(key).sort()[0];
  const now = items.filter((i) => key(i) === first);
  const val = (cat) => now.find((i) => i.category === cat)?.fcstValue;
  return toWeather({ sky: val("SKY"), pty: val("PTY"), temp: val("T1H") });
}