import type { Wallpaper, WeatherSnapshot } from "@/types";

const WEATHER_CACHE_KEY = "nebula.weather.cache.v3";

export type WeatherKind =
  | "clear"
  | "partly"
  | "cloudy"
  | "fog"
  | "rain"
  | "snow"
  | "storm";

export const weatherMeta: Record<
  number,
  { label: string; kind: WeatherKind }
> = {
  0: { label: "Clear sky", kind: "clear" },
  1: { label: "Mostly clear", kind: "partly" },
  2: { label: "Partly cloudy", kind: "partly" },
  3: { label: "Overcast", kind: "cloudy" },
  45: { label: "Foggy", kind: "fog" },
  48: { label: "Rime fog", kind: "fog" },
  51: { label: "Light drizzle", kind: "rain" },
  53: { label: "Drizzle", kind: "rain" },
  55: { label: "Heavy drizzle", kind: "rain" },
  56: { label: "Freezing drizzle", kind: "rain" },
  57: { label: "Freezing drizzle", kind: "rain" },
  61: { label: "Light rain", kind: "rain" },
  63: { label: "Rain", kind: "rain" },
  65: { label: "Heavy rain", kind: "rain" },
  66: { label: "Freezing rain", kind: "rain" },
  67: { label: "Freezing rain", kind: "rain" },
  71: { label: "Light snow", kind: "snow" },
  73: { label: "Snow", kind: "snow" },
  75: { label: "Heavy snow", kind: "snow" },
  77: { label: "Snow grains", kind: "snow" },
  80: { label: "Rain showers", kind: "rain" },
  81: { label: "Rain showers", kind: "rain" },
  82: { label: "Heavy showers", kind: "rain" },
  85: { label: "Snow showers", kind: "snow" },
  86: { label: "Snow showers", kind: "snow" },
  95: { label: "Thunderstorm", kind: "storm" },
  96: { label: "Thunderstorm", kind: "storm" },
  99: { label: "Severe storm", kind: "storm" },
};

export function weatherInfo(code: number) {
  return weatherMeta[code] ?? { label: "Quiet skies", kind: "cloudy" as WeatherKind };
}

interface OpenMeteoResponse {
  current?: {
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    weather_code: number;
    is_day: number;
  };
  hourly?: { time: string[]; temperature_2m: number[]; weather_code: number[] };
  daily?: {
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    weather_code: number[];
  };
}

export async function fetchWeather(
  latitude: number,
  longitude: number,
  city: string
): Promise<WeatherSnapshot> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
    "&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m" +
    "&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min" +
    "&timezone=auto&forecast_days=2";
  const response = await fetch(url);
  if (!response.ok) throw new Error("Weather service is unavailable right now.");
  const data = (await response.json()) as OpenMeteoResponse;
  if (!data.current) throw new Error("Weather data was incomplete. Try again shortly.");
  const nowIndex = (() => {
    if (!data.hourly) return 0;
    const now = new Date();
    const index = data.hourly.time.findIndex((stamp) => new Date(stamp) >= now);
    return index < 0 ? 0 : index;
  })();
  const snapshot: WeatherSnapshot = {
    temperature: Math.round(data.current.temperature_2m),
    apparent: Math.round(data.current.apparent_temperature),
    humidity: Math.round(data.current.relative_humidity_2m),
    wind: Math.round(data.current.wind_speed_10m),
    code: data.current.weather_code,
    isDay: data.current.is_day === 1,
    high: Math.round(data.daily?.temperature_2m_max?.[0] ?? data.current.temperature_2m),
    low: Math.round(data.daily?.temperature_2m_min?.[0] ?? data.current.temperature_2m),
    hourly: (data.hourly?.time ?? [])
      .slice(nowIndex, nowIndex + 6)
      .map((time, offset) => ({
        time,
        temperature: Math.round(data.hourly?.temperature_2m?.[nowIndex + offset] ?? 0),
        code: data.hourly?.weather_code?.[nowIndex + offset] ?? 0,
      })),
    city,
    updatedAt: Date.now(),
  };
  try {
    localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(snapshot));
  } catch {
    /* storage can be unavailable — the snapshot is still returned */
  }
  return snapshot;
}

export function readWeatherCache(): WeatherSnapshot | null {
  try {
    const raw = localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WeatherSnapshot;
    if (typeof parsed.temperature !== "number") return null;
    return parsed;
  } catch {
    return null;
  }
}

export interface GeoResult {
  name: string;
  country?: string;
  admin1?: string;
  latitude: number;
  longitude: number;
}

export async function geocodeCity(query: string): Promise<GeoResult> {
  if (!query.trim()) throw new Error("Enter a city name first.");
  const response = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      query.trim()
    )}&count=1&language=en&format=json`
  );
  if (!response.ok) throw new Error("Location search is unavailable right now.");
  const data = (await response.json()) as { results?: GeoResult[] };
  const result = data.results?.[0];
  if (!result) throw new Error(`We couldn't find "${query.trim()}". Try a nearby city.`);
  return result;
}

interface UnsplashPhoto {
  id: string;
  alt_description?: string;
  description?: string;
  width: number;
  height: number;
  urls: { raw: string; full: string; regular: string; small: string; thumb: string };
  user: { name: string; username: string; links: { html: string } };
  links: { html: string; download_location: string };
}

export async function searchUnsplash(
  query: string,
  apiKey: string,
  page = 1
): Promise<{ wallpapers: Wallpaper[]; total: number }> {
  if (!apiKey.trim()) throw new Error("Add an Unsplash access key to search live wallpapers.");
  const endpoint = query.trim()
    ? `https://api.unsplash.com/search/photos?query=${encodeURIComponent(
        query.trim()
      )}&per_page=24&page=${page}&orientation=landscape`
    : `https://api.unsplash.com/photos?per_page=24&page=${page}&order_by=editorial`;
  const response = await fetch(endpoint, {
    headers: {
      Authorization: `Client-ID ${apiKey.trim()}`,
      "Accept-Version": "v1",
    },
  });
  if (response.status === 401) {
    throw new Error("That Unsplash access key was rejected. Double-check the key and try again.");
  }
  if (response.status === 403) {
    throw new Error("This Unsplash key has hit its rate limit. Try again in an hour.");
  }
  if (!response.ok) throw new Error("Unsplash could not be reached. Try again in a moment.");
  const payload = (await response.json()) as
    | { results: UnsplashPhoto[]; total: number }
    | UnsplashPhoto[];
  const photos = Array.isArray(payload) ? payload : payload.results;
  const total = Array.isArray(payload) ? photos.length : payload.total;
  const wallpapers: Wallpaper[] = photos
    .filter((photo) => photo.urls?.regular)
    .map((photo) => ({
      id: `unsplash-${photo.id}`,
      source: "unsplash" as const,
      url: `${photo.urls.raw}&w=2560&h=1440&fit=crop&q=88`,
      thumb: photo.urls.small,
      title: photo.alt_description || photo.description || "Untitled frame",
      photographer: photo.user?.name,
      photographerUrl: photo.user?.links?.html,
      downloadUrl: photo.links?.html,
      category: query.trim() || "Editorial",
    }));
  return { wallpapers, total };
}
