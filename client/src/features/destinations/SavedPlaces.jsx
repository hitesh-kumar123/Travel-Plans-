import apiClient from "../../services/api/client";
import { useState, useEffect, useRef } from "react";
import { Heart } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

import { Saved, useSavedPlaces } from "./useSavedPlaces";

function read(key) {
  try {
    const ids = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(ids))
      return [
        ...new Set(
          ids.filter(
            (id) => typeof id === "string" && /^[a-f0-9]{24}$/i.test(id),
          ),
        ),
      ];
  } catch {
    /* Private browsing may block storage. */
  }
  return [];
}

export function SavedPlacesProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const storageKey = "packgo_saved:" + (user?._id || user?.id || "guest");
  return (
    <SavedList storageKey={storageKey} account={isAuthenticated}>
      {children}
    </SavedList>
  );
}

function SavedList({ children, storageKey, account }) {
  const [owner, setOwner] = useState(storageKey);
  const activeOwner = useRef(storageKey);
  const [ids, setIds] = useState(() => read(storageKey));
  const [busy, setBusy] = useState(account);
  const [syncError, setSyncError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    activeOwner.current = storageKey;
    if (!account) return;
    const controller = new AbortController();
    setBusy(true);
    apiClient
      .get("/saved", { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setIds(data.ids);
        setSyncError(false);
        try {
          localStorage.setItem(storageKey, JSON.stringify(data.ids));
        } catch {
          /* Browser cache is optional. */
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setSyncError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [storageKey, account, attempt]);
  const [notice, setNotice] = useState("");
  if (owner !== storageKey) {
    setOwner(storageKey);
    setIds(read(storageKey));
    setBusy(account);
    setSyncError(false);
    setNotice("");
  }
  useEffect(() => {
    const sync = (e) => {
      if (e.key === storageKey || e.key === null) setIds(read(storageKey));
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [storageKey]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 2600);
    return () => clearTimeout(timer);
  }, [notice]);
  async function toggle({ _id, name }) {
    if (busy) return;
    const remove = ids.includes(_id);
    if (account) {
      setBusy(true);
      try {
        const { data } = await apiClient.put("/saved/" + _id, {
          saved: !remove,
        });
        if (activeOwner.current !== storageKey) return;
        setIds(data.ids);
        setSyncError(false);
        setNotice(
          remove ? "Removed from saved places" : "Saved to your account",
        );
        try {
          localStorage.setItem(storageKey, JSON.stringify(data.ids));
        } catch {
          /* Account has the authoritative copy. */
        }
      } catch {
        if (activeOwner.current !== storageKey) return;
        setNotice("Could not update saved places. Please try again.");
        setSyncError(true);
      } finally {
        if (activeOwner.current === storageKey) setBusy(false);
      }
      return;
    }
    const next = remove ? ids.filter((id) => id !== _id) : [_id, ...ids];
    setIds(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setNotice(
        remove
          ? `Removed ${name} from saved places`
          : `Saved ${name} on this device`,
      );
    } catch {
      setNotice("Storage unavailable. Changes last until refresh.");
    }
  }
  return (
    <Saved.Provider
      value={{
        ids,
        toggle,
        busy,
        account,
        syncError,
        retrySync: () => setAttempt((x) => x + 1),
      }}
    >
      {children}
      <div
        role="status"
        aria-live="polite"
        className="fixed bottom-6 inset-x-4 z-[70] flex justify-center pointer-events-none"
      >
        {notice && (
          <span className="rounded-2xl shadow-lg bg-[#28221e] px-5 py-3 text-sm font-medium text-white">
            {notice}
          </span>
        )}
      </div>
    </Saved.Provider>
  );
}

export function SaveButton({ place, withText = false }) {
  const { ids, toggle, busy } = useSavedPlaces();
  const saved = ids.includes(place._id);
  return (
    <button
      type="button"
      disabled={busy}
      aria-pressed={saved}
      aria-label={`Save ${place.name}`}
      onClick={() => toggle(place)}
      className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 bg-white/95 text-sm font-semibold shadow-sm transition-transform hover:scale-105 active:scale-95 ${withText ? "px-5 rounded-xl" : "rounded-full"} ${saved ? "text-[#ae382c]" : "text-[#35251b]"}`}
    >
      <Heart
        aria-hidden="true"
        className={`size-5 ${saved ? "fill-current" : "fill-none"}`}
      />
      {withText && (saved ? "Saved" : "Save")}
    </button>
  );
}
