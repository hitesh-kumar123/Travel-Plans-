import { useState } from "react";
import { MapPin } from "lucide-react";
import placePhotos from "../data/placePhotos.json";

function photoSources(url) {
  const local = placePhotos[url]?.file;
  if (local) return [local, url];
  if (
    !url?.startsWith("https://upload.wikimedia.org/wikipedia/commons/") ||
    url.includes("/thumb/")
  )
    return [url];
  const original = url.split("?")[0];
  const thumb =
    original.replace("/commons/", "/commons/thumb/") +
    "/960px-" +
    original.split("/").pop();
  return [thumb, original];
}

export default function PlaceImage({
  images,
  alt,
  className = "",
  loading = "lazy",
}) {
  const [failed, setFailed] = useState([]);
  const src = images
    ?.flatMap(photoSources)
    .find((url) => url && !failed.includes(url));
  if (src) {
    return (
      <img
        key={src}
        src={src}
        alt={alt}
        loading={loading}
        className={className}
        onError={() => setFailed((previous) => [...previous, src])}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={`Photo unavailable for ${alt}`}
      className={`${className} flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#8B5738] to-[#2E2520] text-[#FFE3C7]`}
    >
      <MapPin className="h-8 w-8" aria-hidden="true" />
      <span className="text-xs tracking-widest uppercase">
        Photo unavailable
      </span>
    </div>
  );
}
