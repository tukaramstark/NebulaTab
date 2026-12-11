import { useCallback, useEffect, useId, useState } from "react";
import { motion } from "framer-motion";
import {
  Check,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  MapPin,
  Moon,
  RefreshCw,
  Sun,
  Thermometer,
  Wind,
  X,
  type LucideIcon,
} from "lucide-react";
import type { WeatherSnapshot } from "@/types";
import { useApp } from "@/context/AppContext";
import {
  fetchWeather,
  geocodeCity,
  readWeatherCache,
  weatherInfo,
  type WeatherKind,
} from "@/lib/api";
import { regionOfCity, shortCityName } from "@/lib/utils";
import { cn } from "@/utils/cn";

const iconForKind: Record<WeatherKind, LucideIcon> = {
  clear: Sun,
  partly: CloudSun,
  cloudy: Cloud,
  fog: CloudFog,
  rain: CloudRain,
  snow: CloudSnow,
  storm: CloudLightning,
};

function weatherBackdrop(kind: WeatherKind, isDay: boolean) {
  if (!isDay) {
    return {
      bg: "linear-gradient(135deg, rgba(28, 37, 88, 0.78) 0%, rgba(16, 24, 58, 0.72) 55%, rgba(11, 17, 38, 0.8) 100%)",
      glow: "rgba(165, 180, 252, 0.44)",
      glow2: "rgba(56, 189, 248, 0.28)",
      iconColor: "text-indigo-100",
    };
  }
  switch (kind) {
    case "clear":
      return {
        bg: "linear-gradient(135deg, rgba(29, 98, 206, 0.76) 0%, rgba(21, 70, 158, 0.72) 55%, rgba(14, 42, 98, 0.78) 100%)",
        glow: "rgba(253, 224, 71, 0.46)",
        glow2: "rgba(56, 189, 248, 0.36)",
        iconColor: "text-amber-200",
      };
    case "rain":
    case "storm":
      return {
        bg: "linear-gradient(135deg, rgba(30, 64, 108, 0.78) 0%, rgba(20, 42, 74, 0.74) 55%, rgba(12, 24, 46, 0.82) 100%)",
        glow: "rgba(56, 189, 248, 0.36)",
        glow2: "rgba(129, 140, 248, 0.28)",
        iconColor: "text-sky-200",
      };
    case "snow":
      return {
        bg: "linear-gradient(135deg, rgba(56, 102, 148, 0.76) 0%, rgba(34, 65, 98, 0.74) 55%, rgba(20, 38, 62, 0.8) 100%)",
        glow: "rgba(224, 242, 254, 0.48)",
        glow2: "rgba(165, 243, 252, 0.28)",
        iconColor: "text-cyan-100",
      };
    case "cloudy":
    case "fog":
      return {
        bg: "linear-gradient(135deg, rgba(48, 68, 110, 0.76) 0%, rgba(30, 45, 76, 0.74) 55%, rgba(18, 28, 49, 0.82) 100%)",
        glow: "rgba(186, 204, 232, 0.38)",
        glow2: "rgba(129, 140, 248, 0.24)",
        iconColor: "text-slate-100",
      };
    default:
      return {
        bg: "linear-gradient(135deg, rgba(34, 78, 168, 0.76) 0%, rgba(22, 50, 118, 0.72) 55%, rgba(14, 30, 74, 0.8) 100%)",
        glow: "rgba(125, 211, 252, 0.46)",
        glow2: "rgba(251, 191, 36, 0.24)",
        iconColor: "text-amber-200",
      };
  }
}

export function useWeather() {
  const { settings, toast } = useApp();
  const [snapshot, setSnapshot] = useState<WeatherSnapshot | null>(() => readWeatherCache());
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">(
    readWeatherCache() ? "ready" : "idle"
  );
  const [error, setError] = useState("");

  const load = useCallback(
    async (force = false) => {
      const cached = readWeatherCache();
      if (
        !force &&
        cached &&
        cached.city === settings.weather.city &&
        Date.now() - cached.updatedAt < 20 * 60 * 1000
      ) {
        setSnapshot(cached);
        setStatus("ready");
        return;
      }
      setStatus("loading");
      setError("");
      try {
        const fresh = await fetchWeather(
          settings.weather.latitude,
          settings.weather.longitude,
          settings.weather.city
        );
        setSnapshot(fresh);
        setStatus("ready");
      } catch (caught) {
        const message = caught instanceof Error ? caught.message : "Weather is unavailable.";
        setError(message);
        setStatus(cached && cached.city === settings.weather.city ? "ready" : "error");
        if (force) toast(message, { tone: "error" });
      }
    },
    [settings.weather.latitude, settings.weather.longitude, settings.weather.city, toast]
  );

  useEffect(() => {
    void load();
  }, [load]);

  return { snapshot, status, error, refresh: () => load(true) };
}

function HourlySparkline({ temps }: { temps: number[] }) {
  const gradId = useId();
  if (temps.length < 2) return null;
  const min = Math.min(...temps);
  const max = Math.max(...temps);
  const span = Math.max(1, max - min);
  const col = 70;
  const w = col * temps.length;
  const h = 16;
  const points = temps.map((t, i) => ({
    x: col * i + col / 2,
    y: h - 3.5 - ((t - min) / span) * (h - 7),
  }));
  const d = points
    .map((p, i) => {
      if (i === 0) return `M ${p.x} ${p.y}`;
      const prev = points[i - 1];
      const cx = (prev.x + p.x) / 2;
      return `C ${cx} ${prev.y}, ${cx} ${p.y}, ${p.x} ${p.y}`;
    })
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      className="mb-1 block h-3.5 w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="rgba(255,255,255,0.55)" />
          <stop offset="50%" stopColor="rgba(253,230,138,0.92)" />
          <stop offset="100%" stopColor="rgba(186,230,253,0.8)" />
        </linearGradient>
      </defs>
      <path
        d={d}
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function WeatherWidget({
  variant = "wide",
  compact = false,
}: {
  variant?: "wide" | "card";
  compact?: boolean;
}) {
  const { settings, updateSettings, toast } = useApp();
  const { snapshot, status, error, refresh } = useWeather();
  const [editingCity, setEditingCity] = useState(false);
  const [cityInput, setCityInput] = useState(settings.weather.city);
  const [savingCity, setSavingCity] = useState(false);

  const isF = settings.weather.unit === "f";
  const convert = (value: number) => Math.round(isF ? (value * 9) / 5 + 32 : value);
  const info = snapshot
    ? weatherInfo(snapshot.code)
    : { label: "Checking skies…", kind: "partly" as WeatherKind };
  const Icon = iconForKind[info.kind];
  const palette = weatherBackdrop(info.kind, snapshot ? snapshot.isDay : true);
  const cityMain = shortCityName(settings.weather.city);
  const cityRegion = regionOfCity(settings.weather.city);

  const applyCity = async () => {
    const trimmed = cityInput.trim();
    if (!trimmed) return;
    setSavingCity(true);
    try {
      const geo = await geocodeCity(trimmed);
      const formatted = [geo.name, geo.admin1, geo.country]
        .filter((part, idx, arr) => part && arr.indexOf(part) === idx)
        .join(", ");
      updateSettings((prev) => ({
        ...prev,
        weather: {
          ...prev.weather,
          city: formatted || geo.name,
          latitude: geo.latitude,
          longitude: geo.longitude,
        },
      }));
      setEditingCity(false);
      toast(`Weather set to ${geo.name}`);
    } catch (caught) {
      toast(caught instanceof Error ? caught.message : "City not found", { tone: "error" });
    } finally {
      setSavingCity(false);
    }
  };

  const cityEditor = editingCity ? (
    <div className="mb-2 flex items-center gap-1.5">
      <input
        autoFocus
        value={cityInput}
        onChange={(event) => setCityInput(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") void applyCity();
          if (event.key === "Escape") setEditingCity(false);
        }}
        placeholder="Enter city name…"
        aria-label="Change weather city"
        className="h-7 min-w-0 flex-1 rounded-xl border border-white/30 bg-white/16 px-2.5 text-xs text-white outline-none placeholder:text-white/65"
      />
      <button
        type="button"
        disabled={savingCity}
        onClick={() => void applyCity()}
        aria-label="Save city"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-white/22 text-white transition hover:bg-white/32"
      >
        <Check className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => setEditingCity(false)}
        aria-label="Cancel city change"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-white/12 text-white/80 transition hover:bg-white/22"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  ) : null;

  return (
    <section
      aria-label="Weather"
      className="relative flex h-full min-h-0 flex-col justify-between overflow-hidden rounded-[var(--card-radius)] border border-white/24 p-[var(--card-pad)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.34),0_22px_54px_-26px_rgba(3,7,24,0.72)] backdrop-blur-2xl backdrop-saturate-150"
      style={{ background: palette.bg }}
    >
      <div
        className="pointer-events-none absolute -right-12 -top-14 h-40 w-40 rounded-full blur-2xl orb"
        style={{ background: `radial-gradient(circle, ${palette.glow}, transparent 70%)` }}
      />
      <div
        className="pointer-events-none absolute -bottom-14 -left-8 h-36 w-36 rounded-full blur-2xl"
        style={{ background: `radial-gradient(circle, ${palette.glow2}, transparent 70%)` }}
      />

      <div className="relative z-10 flex min-h-0 flex-1 flex-col justify-between">
        {cityEditor}

        {variant === "wide" ? (
          <>
            {/* Top row: location + large icon & temperature */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => {
                    setCityInput(settings.weather.city);
                    setEditingCity(true);
                  }}
                  title={`${settings.weather.city} — click to change`}
                  className="group inline-flex max-w-full items-center gap-1.5 rounded-lg text-left transition hover:opacity-90"
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-white/80" />
                  <span className="truncate font-display text-[13px] font-semibold tracking-tight text-white">
                    {cityMain}
                  </span>
                </button>
                {cityRegion && (
                  <p className="truncate pl-5 text-[10.5px] text-white/70">{cityRegion}</p>
                )}

                <div className="mt-1.5 flex items-center gap-3 [@media(min-height:860px)]:mt-2.5">
                  {snapshot ? (
                    <div className="flex items-baseline gap-0.5">
                      <motion.span
                        key={`${snapshot.temperature}-${settings.weather.unit}`}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="clock-display text-[36px] font-normal leading-none text-white [@media(min-height:860px)]:text-[44px]"
                      >
                        {convert(snapshot.temperature)}°
                      </motion.span>
                      <button
                        type="button"
                        onClick={() =>
                          updateSettings((prev) => ({
                            ...prev,
                            weather: { ...prev.weather, unit: isF ? "c" : "f" },
                          }))
                        }
                        title="Switch °C / °F"
                        className="rounded-md px-1 py-0.5 text-[11px] font-semibold text-white/70 transition hover:bg-white/15 hover:text-white"
                      >
                        {isF ? "F" : "C"}
                      </button>
                    </div>
                  ) : (
                    <div className="h-10 w-20 animate-pulse rounded-xl bg-white/18" />
                  )}

                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-white/95">
                      {status === "loading" && !snapshot ? "Updating…" : info.label}
                    </p>
                    {snapshot && (
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10.5px] text-white/75 tabular">
                        <span className="inline-flex items-center gap-0.5" title="Feels like">
                          <Thermometer className="h-2.5 w-2.5 opacity-75" />
                          {convert(snapshot.apparent)}°
                        </span>
                        <span className="inline-flex items-center gap-0.5" title="Humidity">
                          <Droplets className="h-2.5 w-2.5 opacity-75" />
                          {snapshot.humidity}%
                        </span>
                        <span className="inline-flex items-center gap-0.5" title="Wind km/h">
                          <Wind className="h-2.5 w-2.5 opacity-75" />
                          {snapshot.wind}
                        </span>
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/24 bg-white/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.32)] backdrop-blur-md">
                  {snapshot && !snapshot.isDay ? (
                    <Moon className="h-5.5 w-5.5 text-indigo-100" strokeWidth={1.75} />
                  ) : (
                    <Icon className={cn("h-5.5 w-5.5", palette.iconColor)} strokeWidth={1.75} />
                  )}
                </div>
                {snapshot && (
                  <span className="font-mono-tabular text-[10px] font-medium text-white/80">
                    H {convert(snapshot.high)}° · L {convert(snapshot.low)}°
                  </span>
                )}
              </div>
            </div>

            {/* Bottom hourly strip */}
            {snapshot && snapshot.hourly.length > 0 ? (
              <div className="mt-1.5 hidden items-end gap-2 border-t border-white/15 pt-2 [@media(min-height:690px)]:flex">
                <div className="min-w-0 flex-1">
                  <div className="hidden [@media(min-height:860px)]:block">
                    <HourlySparkline temps={snapshot.hourly.map((h) => convert(h.temperature))} />
                  </div>
                  <div className="grid grid-cols-6">
                    {snapshot.hourly.map((hour, index) => {
                      const hourInfo = weatherInfo(hour.code);
                      const HourIcon = iconForKind[hourInfo.kind];
                      const label = new Intl.DateTimeFormat("en-US", { hour: "numeric" }).format(
                        new Date(hour.time)
                      );
                      return (
                        <div key={hour.time} className="flex flex-col items-center gap-[1px]">
                          <span className="text-[9px] leading-tight text-white/68">
                            {index === 0 ? "Now" : label.replace(" ", "")}
                          </span>
                          <HourIcon className="my-[1px] h-3 w-3 text-white/92" strokeWidth={1.8} />
                          <span className="text-[10px] font-semibold leading-tight tabular text-white">
                            {convert(hour.temperature)}°
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void refresh()}
                  aria-label="Refresh weather"
                  title="Refresh forecast"
                  className="mb-0.5 flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white/75 transition hover:bg-white/20 hover:text-white"
                >
                  <RefreshCw className={cn("h-3 w-3", status === "loading" && "animate-spin")} />
                </button>
              </div>
            ) : !snapshot ? (
              <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/15 pt-2">
                <p className="truncate text-[10.5px] text-white/75">
                  {error || "Connect to refresh live weather."}
                </p>
                <button
                  type="button"
                  onClick={() => void refresh()}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/22 bg-white/14 px-2 py-0.5 text-[10px] font-medium text-white hover:bg-white/24"
                >
                  <RefreshCw className="h-2.5 w-2.5" /> Retry
                </button>
              </div>
            ) : null}
          </>
        ) : (
          /* Vertical compact card layout */
          <>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setCityInput(settings.weather.city);
                    setEditingCity(true);
                  }}
                  title={`${settings.weather.city} — click to change`}
                  className="inline-flex max-w-full items-center gap-1 text-left text-[11px] font-semibold text-white/85 hover:text-white"
                >
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{cityMain}</span>
                </button>
                {cityRegion && (
                  <p className="truncate text-[10px] text-white/65">{cityRegion}</p>
                )}
                {snapshot ? (
                  <div className="mt-1.5 flex items-baseline gap-1">
                    <span className="clock-display text-[38px] font-normal leading-none">
                      {convert(snapshot.temperature)}°
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateSettings((prev) => ({
                          ...prev,
                          weather: { ...prev.weather, unit: isF ? "c" : "f" },
                        }))
                      }
                      className="rounded px-1 text-[11px] font-semibold text-white/70 hover:bg-white/15 hover:text-white"
                    >
                      {isF ? "F" : "C"}
                    </button>
                  </div>
                ) : (
                  <div className="mt-2 h-9 w-20 animate-pulse rounded-xl bg-white/18" />
                )}
                <p className="mt-1 text-xs font-medium text-white/85">{info.label}</p>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/22 bg-white/14">
                {snapshot && !snapshot.isDay ? (
                  <Moon className="h-5 w-5 text-indigo-100" />
                ) : (
                  <Icon className={cn("h-5 w-5", palette.iconColor)} />
                )}
              </div>
            </div>

            {snapshot && (
              <>
                <div className="mt-2.5 flex items-center gap-2.5 text-[10.5px] text-white/75 tabular">
                  <span className="inline-flex items-center gap-1">
                    <Droplets className="h-3 w-3" /> {snapshot.humidity}%
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Wind className="h-3 w-3" /> {snapshot.wind} km/h
                  </span>
                  <span className="ml-auto font-mono-tabular text-[10px]">
                    {convert(snapshot.high)}° / {convert(snapshot.low)}°
                  </span>
                </div>
                {!compact && snapshot.hourly.length > 0 && (
                  <div className="mt-2.5 grid grid-cols-6 gap-1 border-t border-white/15 pt-2">
                    {snapshot.hourly.map((hour, index) => {
                      const HourIcon = iconForKind[weatherInfo(hour.code).kind];
                      const label = new Intl.DateTimeFormat("en-US", { hour: "numeric" }).format(
                        new Date(hour.time)
                      );
                      return (
                        <div key={hour.time} className="flex flex-col items-center gap-0.5">
                          <span className="text-[9.5px] text-white/60">
                            {index === 0 ? "Now" : label.replace(" ", "")}
                          </span>
                          <HourIcon className="h-3 w-3 text-white/90" />
                          <span className="text-[10.5px] font-semibold tabular">
                            {convert(hour.temperature)}°
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}
