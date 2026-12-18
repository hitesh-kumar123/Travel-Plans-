import VisitInfo from "../trips/VisitInfo";
import AddToTrip from "../trips/AddToTrip";
import { SaveButton } from "./SavedPlaces";
import PlaceImage from "../../components/PlaceImage";
import LoadingState from "../../components/LoadingState";
import DestinationCard from "../../components/DestinationCard";
import placePhotos from "../../data/placePhotos.json";
import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate, useLocation } from "react-router-dom";
import { destinationsApi } from "../../services/api/destinationsApi";
import { useAuth } from "../../context/AuthContext";
import CreateTripModal from "../trips/CreateTripModal";
import { ChevronRight, ArrowRight } from "lucide-react";

export const DestinationDetailPage = () => {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [destination, setDestination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);

  const [nearby, setNearby] = useState([]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNearby([]);
    setIsPlanModalOpen(false);
    async function loadDestination() {
      try {
        const { data } = await destinationsApi.getById(id);
        if (!active) return;
        setDestination(data);
        setLoading(false);
        if (data.city && data.state) {
          const response = await destinationsApi
            .getAll({
              city: data.city,
              state: data.state,
              limit: 5,
            })
            .catch(() => null);
          const places = response?.data?.destinations || [];
          if (active)
            setNearby(
              places
                .filter(
                  (item) =>
                    item._id !== data._id &&
                    item.city === data.city &&
                    item.state === data.state,
                )
                .slice(0, 3),
            );
        }
      } catch {
        if (active) {
          setDestination(null);
          setLoading(false);
        }
      }
    }
    loadDestination();
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (isAuthenticated && location.state?.planTrip) {
      setIsPlanModalOpen(true);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [isAuthenticated, location, navigate]);

  const handlePlanClick = () => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: location, planTrip: true } });
    } else {
      setIsPlanModalOpen(true);
    }
  };

  if (loading)
    return <LoadingState fullPage message="Loading destination..." />;
  if (!destination) {
    return (
      <section className="min-h-[65vh] py-48 text-center space-y-6">
        <h1 className="font-serif text-3xl">Destination unavailable</h1>
        <Link className="underline text-[#6C2F00]" to="/explore">
          Back to Explore
        </Link>
      </section>
    );
  }

  const {
    name,
    city,
    state,
    type,
    significance,
    best_time_to_visit,
    time_needed_hrs,
    entrance_fee_inr,
    images,
  } = destination;
  const photo = placePhotos[images?.[0]];
  const tagline = [...new Set([city, state, "India"])]
    .filter(Boolean)
    .join(", ");
  const facts = [
    [
      "Best time to visit",
      best_time_to_visit === "All" ? "Any time" : best_time_to_visit,
    ],
    [
      "Time needed",
      time_needed_hrs === 1
        ? "1 hour"
        : time_needed_hrs
          ? time_needed_hrs + " hours"
          : null,
    ],
    [
      "Listed entry fee",
      entrance_fee_inr == null
        ? null
        : entrance_fee_inr === 0
          ? "Free"
          : "₹" + entrance_fee_inr,
    ],
    [
      "Weekly closure",
      [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
      ].includes(destination.weekly_off)
        ? destination.weekly_off
        : null,
    ],
    ["Type", type],
    ["Significance", significance],
    ["Rating", destination.rating && destination.rating + " / 5"],
  ].filter(([, value]) => value);

  return (
    <div className="bg-[#FCF9F8] text-[#1C1B1B] min-h-screen">
      {/* ── 1. CINEMATIC HERO SECTION ── */}
      <section className="relative min-h-[min(72svh,720px)] pt-32 w-full flex items-end pb-10 sm:pb-16 px-4 sm:px-8 lg:px-16">
        <div className="absolute inset-0 z-0 overflow-hidden">
          <PlaceImage
            images={images}
            alt={name}
            loading="eager"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/35" />
          <div className="absolute inset-0 scrim-bottom" />
        </div>

        <div className="relative z-10 min-w-0 w-full max-w-7xl mx-auto text-white space-y-4">
          <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-widest text-[#FFB68C] opacity-90">
            <Link to="/explore" className="hover:underline">
              Explore
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span>Destinations</span>
          </div>

          <h1 className="font-serif text-[clamp(2rem,7vw,4.5rem)] font-bold leading-[1.14] drop-shadow-sm">
            {name}
          </h1>
          <p className="text-base sm:text-xl text-[#FCF9F8]/90 max-w-2xl font-normal leading-relaxed">
            {tagline}
          </p>

          <div className="pt-4 flex flex-wrap items-center gap-3">
            <Link
              to={
                "/plan?" +
                new URLSearchParams({
                  city: destination.city,
                  place: destination._id,
                })
              }
              className="primary-action"
            >
              Plan this trip <ArrowRight size={16} />
            </Link>
            <button
              type="button"
              onClick={handlePlanClick}
              className="bg-white/95 rounded-xl text-sm font-semibold text-primary px-4 min-h-11 flex items-center gap-2"
            >
              <span>Blank trip</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            {isAuthenticated && (
              <AddToTrip key={destination._id} place={destination} />
            )}
            <SaveButton place={destination} withText />
          </div>
        </div>
      </section>

      {facts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-16 py-10 sm:py-16">
          <h2 className="font-serif text-3xl sm:text-4xl font-bold mb-8">
            Plan your visit
          </h2>
          <dl className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-8">
            {facts.map(([label, value]) => (
              <div key={label} className="border-t border-[#DAC2B6] pt-4">
                <dt className="text-xs uppercase tracking-widest text-[#6C2F00]">
                  {label}
                </dt>
                <dd className="font-serif text-xl sm:text-2xl mt-2">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 p-4 rounded-2xl bg-white border border-outline-variant/60">
            <VisitInfo key={destination._id} place={destination} />
          </div>
          {photo && (
            <a
              className="inline-block text-xs underline text-[#6C2F00] mt-8"
              href={photo.source}
              target="_blank"
              rel="noreferrer"
            >
              Photo source · {photo.credit}
            </a>
          )}
          {images?.[0]?.startsWith(
            "https://upload.wikimedia.org/wikipedia/commons/",
          ) && (
            <a
              className="inline-block text-xs underline text-[#6C2F00] mt-8"
              href={
                "https://commons.wikimedia.org/wiki/File:" +
                images[0].split("/").pop()
              }
              target="_blank"
              rel="noreferrer"
            >
              Photo credits and licence on Wikimedia Commons
            </a>
          )}
        </section>
      )}

      {nearby.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-16 pb-20">
          <h2 className="font-serif text-3xl sm:text-4xl font-bold mb-8">
            More in {city}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {nearby.map((place) => (
              <DestinationCard key={place._id} destination={place} />
            ))}
          </div>
        </section>
      )}

      <section className="bg-[#F6F3F2] py-12 sm:py-16 px-4 sm:px-8 border-t border-[#DAC2B6]/30 text-center">
        <div className="max-w-2xl mx-auto space-y-6">
          <h2 className="font-serif text-4xl sm:text-6xl font-bold text-[#1C1B1B]">
            Ready to plan your visit?
          </h2>
          <p className="text-base text-[#54433A] leading-relaxed">
            Add {name} to your travel plans.
          </p>
          <div className="pt-2">
            <Link
              to={
                "/plan?" +
                new URLSearchParams({
                  city: destination.city,
                  place: destination._id,
                })
              }
              className="primary-action"
            >
              Plan this trip <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* Plan Journey Modal */}
      {isPlanModalOpen && (
        <CreateTripModal
          isOpen={isPlanModalOpen}
          onClose={() => setIsPlanModalOpen(false)}
          initialDestination={name}
          initialDestinationId={destination._id}
          onTripCreated={(newTrip) => {
            setIsPlanModalOpen(false);
            navigate(`/trips/${newTrip._id}`);
          }}
        />
      )}
    </div>
  );
};

export default DestinationDetailPage;
