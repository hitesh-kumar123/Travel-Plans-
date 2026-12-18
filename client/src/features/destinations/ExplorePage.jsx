import { useState, useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { destinationsApi } from "../../services/api/destinationsApi";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  LayoutGrid,
  Flame,
  Landmark,
  Heart,
} from "lucide-react";
import { PlacePreview, PlaceTile } from "./PlaceTile";
import { useSavedPlaces } from "./useSavedPlaces";

const tabs = [
  ["all", "All places", LayoutGrid],
  ["popular", "Popular", Flame],
  ["experiences", "Culture", Landmark],
  ["saved", "Saved", Heart],
];
const regions = [
  "North India",
  "North East India",
  "South India",
  "West India",
  "East India",
  "Central India",
];
const empty = { destinations: [], total: 0, totalPages: 1 };
const limit = 9;

export const ExplorePage = () => {
  const [params, setParams] = useSearchParams();
  const tab =
    params.get("zone") === "popular"
      ? "popular"
      : tabs.find(([key]) => key === params.get("tab"))?.[0] || "all";
  const zone = regions.includes(params.get("zone")) ? params.get("zone") : "";
  const search = params.get("search") || "";
  const page = Math.max(1, parseInt(params.get("page"), 10) || 1);
  const { ids, account, busy, syncError, retrySync } = useSavedPlaces();
  const selected = tab === "saved" ? ids.join(",") : undefined;
  const [query, setQuery] = useState(search);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const filters = useRef(null);
  const { destinations, total, totalPages } = result;
  const first = Math.max(1, Math.min(page - 2, totalPages - 4));

  function update(changes) {
    const next = new URLSearchParams({
      zone,
      search,
      tab,
      page: 1,
      ...changes,
    });
    if (next.get("tab") === "all") next.delete("tab");
    if (next.get("page") === "1") next.delete("page");
    if (!next.get("search")) next.delete("search");
    if (!next.get("zone")) next.delete("zone");
    setParams(next);
    if (changes.page) filters.current?.scrollIntoView({ block: "start" });
  }

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);
  useEffect(() => {
    setQuery(search);
  }, [search]);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      setLoading(true);
      setError(false);
      setPreview(null);
      try {
        const data =
          selected === ""
            ? empty
            : (
                await destinationsApi.getAll(
                  { tab, zone, search, page, limit, ids: selected },
                  signal,
                )
              ).data;
        if (signal.aborted) return;
        if (!Array.isArray(data.destinations))
          throw new Error("Invalid response");
        if (page > data.totalPages) {
          const next = new URLSearchParams(params);
          next.set("page", data.totalPages);
          setParams(next, { replace: true });
        } else setResult(data);
      } catch {
        if (!signal.aborted) setError(true);
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [tab, zone, search, page, selected, retry, params, setParams]);

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-16">
      <h1 className="text-center text-4xl sm:text-6xl font-bold tracking-tight">
        Explore <em className="text-primary">India</em>
      </h1>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          update({ search: query.trim() });
        }}
        className="mx-auto mt-5 sm:mt-7 flex items-center max-w-2xl gap-1 rounded-full border border-outline-variant bg-white pl-5 p-1.5 shadow-sm focus-within:ring-2 focus-within:ring-primary"
      >
        <input
          aria-label="Search places"
          type="text"
          inputMode="search"
          placeholder="Search places, cities or states"
          className="min-w-0 flex-1 focus-visible:outline-none placeholder:text-sm"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              update({ search: "" });
            }}
            aria-label="Clear search"
            className="grid place-items-center size-11"
          >
            <X size={18} />
          </button>
        )}
        <button
          aria-label="Search"
          className="grid place-items-center size-11 rounded-full bg-primary hover:bg-primary-container text-white"
        >
          <Search size={20} />
        </button>
      </form>
      <section
        ref={filters}
        aria-label="Explore destinations"
        className="mt-6 sm:mt-10 scroll-mt-24"
      >
        <div className="flex flex-wrap items-center gap-y-3 gap-x-4 justify-between">
          <div className="grid grid-cols-4 w-full sm:flex sm:w-auto gap-1 sm:gap-2">
            {tabs.map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                aria-pressed={tab === key}
                onClick={() => update({ tab: key })}
                className={
                  "flex flex-col sm:flex-row gap-1 sm:gap-2 items-center justify-center min-h-11 py-2 sm:px-4 rounded-xl sm:rounded-full font-semibold text-xs sm:text-sm transition-colors " +
                  (tab === key
                    ? "bg-primary text-white"
                    : "hover:bg-surface-container text-on-surface-variant")
                }
              >
                <Icon size={17} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
          <select
            aria-label="Region"
            value={zone}
            onChange={(e) => update({ zone: e.target.value })}
            className="min-h-11 rounded-xl border border-outline-variant bg-white px-3 text-sm font-medium"
          >
            <option value="">All regions</option>
            {regions.map((region) => (
              <option key={region}>{region}</option>
            ))}
          </select>
          <div
            role="status"
            className="text-xs sm:text-sm text-on-surface-variant flex flex-wrap items-center gap-2 sm:w-full"
          >
            {loading ? (
              "Loading places…"
            ) : error ? (
              ""
            ) : (
              <>
                {total} {total === 1 ? "place" : "places"}
                {tab === "popular"
                  ? " · 4.7+"
                  : tab === "saved"
                    ? account
                      ? " · Your account"
                      : " · On this device"
                    : ""}
              </>
            )}
            {(zone || search) && (
              <button
                className="text-primary underline underline-offset-4 py-2"
                onClick={() => {
                  setQuery("");
                  update({ zone: "", search: "" });
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
        {tab === "saved" && ids.length > 0 && (
          <Link to="/plan?saved=1" className="primary-action mt-4">
            Plan with saved places
          </Link>
        )}
        {tab === "saved" && syncError && (
          <p role="alert" className="mt-4">
            Could not sync saved places.{" "}
            <button className="underline" onClick={retrySync}>
              Retry
            </button>
          </p>
        )}
        {loading || (tab === "saved" && busy) ? (
          <div className="place-board mt-5" aria-hidden="true">
            {Array.from({ length: limit }, (_, i) => (
              <div
                key={i}
                className="place-tile break-inside-avoid animate-pulse"
              >
                <div className="tile-photo rounded-2xl bg-surface-container" />
                <div className="mt-3 h-5 w-2/3 bg-surface-container rounded" />
                <div className="mt-2 h-4 w-1/3 bg-surface-container rounded" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div role="alert" className="text-center py-20">
            <p className="mb-4">We couldn't load these places.</p>
            <button
              className="primary-action"
              onClick={() => setRetry((n) => n + 1)}
            >
              Try again
            </button>
          </div>
        ) : !destinations.length ? (
          <div className="py-20 text-center">
            <h2 className="text-3xl font-bold">
              {selected === "" ? "No saved places yet" : "No matching places"}
            </h2>
            <p className="mt-3 mb-6 text-on-surface-variant">
              {selected === ""
                ? "Tap the heart on a place to save it here."
                : "Try another search or clear your filters."}
            </p>
            <button
              className="primary-action"
              onClick={() => {
                setQuery("");
                setParams({});
              }}
            >
              Explore all places
            </button>
          </div>
        ) : (
          <>
            <div className="place-board mt-5">
              {destinations.map((place, i) => (
                <PlaceTile
                  key={place._id}
                  place={place}
                  onPreview={setPreview}
                  priority={i < 2 || i % 3 === 0}
                />
              ))}
            </div>
            {totalPages > 1 && (
              <nav
                aria-label="Results pages"
                className="mt-6 flex gap-2 items-center justify-center"
              >
                <button
                  aria-label="Previous page"
                  className="page-button"
                  disabled={page === 1}
                  onClick={() => update({ page: page - 1 })}
                >
                  <ChevronLeft />
                </button>
                <span className="sm:hidden text-sm px-4">
                  {page} of {totalPages}
                </span>
                <div className="hidden sm:flex gap-2">
                  {Array.from(
                    { length: Math.min(5, totalPages) },
                    (_, i) => first + i,
                  ).map((n) => (
                    <button
                      key={n}
                      aria-current={page === n ? "page" : undefined}
                      className="page-button"
                      onClick={() => update({ page: n })}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <button
                  aria-label="Next page"
                  className="page-button"
                  disabled={page === totalPages}
                  onClick={() => update({ page: page + 1 })}
                >
                  <ChevronRight />
                </button>
              </nav>
            )}
          </>
        )}
      </section>
      {preview && (
        <PlacePreview place={preview} onClose={() => setPreview(null)} />
      )}
    </main>
  );
};

export default ExplorePage;
