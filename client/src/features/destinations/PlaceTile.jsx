import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Eye, Star, MapPin, X } from "lucide-react";
import PlaceImage from "../../components/PlaceImage";
import { SaveButton } from "./SavedPlaces";

const fee = (value) =>
  value == null
    ? null
    : value === 0
      ? "Free entry"
      : "₹" + value.toLocaleString("en-IN") + " entry";

export function PlaceTile({ place, onPreview, priority }) {
  const { _id, name, city, state, images, rating, entrance_fee_inr } = place;
  return (
    <article className="place-tile group relative min-w-0 break-inside-avoid">
      <Link to={`/destinations/${_id}`} className="block rounded-2xl">
        <div className="tile-photo relative overflow-hidden rounded-2xl bg-surface-container image-zoom">
          <PlaceImage
            images={images}
            alt={name}
            loading={priority ? "eager" : "lazy"}
            className="absolute inset-0 size-full object-cover"
          />
          {rating > 0 && (
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
              <Star
                className="size-3.5 fill-[#ffd697] text-[#ffd697]"
                aria-hidden="true"
              />
              {rating.toFixed(1)}
            </span>
          )}
        </div>
        <div className="px-0.5 pt-3">
          <h2 className="line-clamp-2 font-serif text-lg sm:text-2xl font-bold leading-tight group-hover:text-primary [overflow-wrap:anywhere]">
            {name}
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs sm:text-sm text-on-surface-variant">
            <span className="inline-flex items-start gap-1">
              <MapPin className="size-3.5 mt-0.5 shrink-0 text-primary" />
              {[...new Set([city, state])].filter(Boolean).join(", ")}
            </span>
            {entrance_fee_inr != null && (
              <span className="font-medium">{fee(entrance_fee_inr)}</span>
            )}
          </div>
        </div>
      </Link>
      <div className="absolute right-2 top-2 sm:right-3 sm:top-3 flex flex-col gap-1.5">
        <SaveButton place={place} />
        <button
          type="button"
          aria-label={`Preview ${name}`}
          title="Quick preview"
          onClick={() => onPreview(place)}
          className="preview-button inline-flex size-11 items-center justify-center rounded-full bg-white/95 shadow-sm hover:text-primary transition-all"
        >
          <Eye className="size-5" />
        </button>
      </div>
    </article>
  );
}

export function PlacePreview({ place, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const facts = [
    place.type,
    fee(place.entrance_fee_inr),
    place.time_needed_hrs === 1
      ? "1 hour"
      : place.time_needed_hrs && place.time_needed_hrs + " hours",
    place.best_time_to_visit &&
      place.best_time_to_visit !== "All" &&
      "Best time: " + place.best_time_to_visit.toLowerCase(),
  ].filter(Boolean);
  return (
    <dialog
      ref={ref}
      aria-labelledby="preview-title"
      onCancel={onClose}
      onClick={(e) => {
        if (e.currentTarget === e.target) onClose();
      }}
      className="fixed m-auto max-h-[90dvh] w-[min(34rem,92vw)] rounded-3xl bg-surface text-on-surface shadow-xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      <div className="relative">
        <PlaceImage
          images={place.images}
          alt={place.name}
          loading="eager"
          className="w-full h-[min(38dvh,20rem)] object-cover"
        />
        <button
          type="button"
          aria-label="Close preview"
          onClick={onClose}
          className="absolute right-4 top-4 grid place-items-center size-11 rounded-full bg-white"
        >
          <X className="size-5" />
        </button>
        <div className="p-5 sm:p-8">
          <p className="text-sm text-primary">
            {[...new Set([place.city, place.state])].filter(Boolean).join(", ")}
          </p>
          <h2
            id="preview-title"
            className="mt-1 text-3xl font-bold [overflow-wrap:anywhere]"
          >
            {place.name}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-on-surface-variant">
            {facts.join(" · ")}
          </p>
          <div className="mt-6 flex items-center gap-3">
            <Link to={`/destinations/${place._id}`} className="primary-action">
              View details <ArrowUpRight className="size-4" />
            </Link>
            <SaveButton place={place} />
          </div>
        </div>
      </div>
    </dialog>
  );
}
