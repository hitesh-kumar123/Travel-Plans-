import PlaceImage from "../../components/PlaceImage";
import LoadingState from "../../components/LoadingState";
import DestinationCard from "../../components/DestinationCard";
import placePhotos from "../../data/placePhotos.json";
import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { destinationsApi } from "../../services/api/destinationsApi";
import { useAuth } from "../../context/AuthContext";
import CreateTripModal from "../trips/CreateTripModal";
import { ChevronRight, ArrowRight } from "lucide-react";

export const DestinationDetailPage = () => {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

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

  const handlePlanClick = () => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: `/destinations/${id}` } });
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
  const tagline = [city, state, "India"].filter(Boolean).join(", ");
  const facts = [
    [
      "Best time to visit",
      best_time_to_visit === "All" ? "Any time" : best_time_to_visit,
    ],
    ["Time needed", time_needed_hrs ? time_needed_hrs + " hrs" : null],
    [
      "Entry fee",
      entrance_fee_inr == null
        ? null
        : entrance_fee_inr === 0
          ? "Free"
          : "₹" + entrance_fee_inr,
    ],
    ["Type", type],
    ["Significance", significance],
    ["Rating", destination.rating && destination.rating + " / 5"],
  ].filter(([, value]) => value);

  return (
    <div className="bg-[#FCF9F8] text-[#1C1B1B] min-h-screen">
      {/* ── 1. CINEMATIC HERO SECTION ── */}
      <section className="relative h-[88vh] min-h-[620px] w-full flex items-end pb-20 px-4 sm:px-8 lg:px-16">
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

        <div className="relative z-10 w-full max-w-7xl mx-auto text-white space-y-4">
          <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-widest text-[#FFB68C] opacity-90">
            <Link to="/explore" className="hover:underline">
              Explore
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span>Destinations</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span>{name}</span>
          </div>

          <h1 className="font-serif text-5xl sm:text-7xl lg:text-8xl font-bold leading-tight drop-shadow-sm">
            {name}
          </h1>
          <p className="text-base sm:text-xl text-[#FCF9F8]/90 max-w-2xl font-normal leading-relaxed">
            {tagline}
          </p>

          <div className="pt-4">
            <button
              type="button"
              onClick={handlePlanClick}
              className="bg-[#FCF9F8] text-[#1C1B1B] px-8 py-4 text-xs font-semibold uppercase tracking-widest rounded hover:bg-[#F0EDED] hover:-translate-y-0.5 transition-all shadow-md cursor-pointer inline-flex items-center gap-2"
            >
              <span>Plan This Trip</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {facts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-16 py-16">
          <h2 className="font-serif text-3xl sm:text-4xl font-bold mb-8">
            Plan your visit
          </h2>
          <dl className="grid grid-cols-2 md:grid-cols-3 gap-8">
            {facts.map(([label, value]) => (
              <div key={label} className="border-t border-[#DAC2B6] pt-4">
                <dt className="text-xs uppercase tracking-widest text-[#6C2F00]">
                  {label}
                </dt>
                <dd className="font-serif text-xl sm:text-2xl mt-2 capitalize">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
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

      <section className="bg-[#F6F3F2] py-24 sm:py-32 px-4 sm:px-8 border-t border-[#DAC2B6]/30 text-center">
        <div className="max-w-2xl mx-auto space-y-6">
          <h2 className="font-serif text-4xl sm:text-6xl font-bold text-[#1C1B1B]">
            Ready to make {name} your next journey?
          </h2>
          <p className="text-base text-[#54433A] leading-relaxed">
            Add {name} to your travel plans.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={handlePlanClick}
              className="bg-[#1C1B1B] text-white px-10 py-4 text-xs font-semibold uppercase tracking-widest rounded hover:bg-[#6C2F00] transition-colors shadow-md cursor-pointer inline-flex items-center gap-2"
            >
              <span>Plan This Trip</span>
              <ArrowRight className="w-4 h-4" />
            </button>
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
