// hooks/useWeather.js
"use client";

import { useEffect, useState } from "react";

// Current position from the browser (asks the user for permission).
// Resolves to null if denied, unsupported or too slow: the caller then uses the default (Seoul).
// Our own timer is needed because the built-in "timeout" does not count the time the
// permission prompt is open, and letter submit must never wait for that.
function getPosition() {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return resolve(null);
    const timer = setTimeout(() => resolve(null), 10000);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        clearTimeout(timer);
        resolve({ lat: p.coords.latitude, lon: p.coords.longitude });
      },
      () => {
        clearTimeout(timer);
        resolve(null);
      },
      { timeout: 10000, maximumAge: 10 * 60 * 1000 }
    );
  });
}

async function requestWeather(pos) {
  // 2 decimals (~1km) is plenty for a 5km forecast grid and shares less precise location
  const qs = pos ? `?lat=${pos.lat.toFixed(2)}&lon=${pos.lon.toFixed(2)}` : "";
  try {
    const res = await fetch(`/api/weather${qs}`);
    const json = res.ok ? await res.json() : null;
    return json && json.emoji ? json : null;
  } catch {
    return null;
  }
}

// One lookup per page load, shared by every component that asks for the weather.
// It never rejects: on any failure it resolves to null (letters still work without weather).
let weatherPromise = null;

export function loadWeather() {
  if (!weatherPromise) {
    weatherPromise = (async () => {
      const pos = await getPosition();
      let weather = await requestWeather(pos);
      // Position outside Korea or API error: try the default location once
      if (!weather && pos) weather = await requestWeather(null);
      return weather;
    })().then((w) => {
      if (!w) weatherPromise = null; // failed: allow a retry on the next call
      return w;
    });
  }
  return weatherPromise;
}

// { weather: { emoji, label, temp } | null, loading }
export default function useWeather() {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    loadWeather().then((w) => {
      if (cancelled) return;
      setWeather(w);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return { weather, loading };
}