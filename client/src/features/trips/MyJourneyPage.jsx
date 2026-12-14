import PlaceImage from "../../components/PlaceImage";
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { tripsApi } from "../../services/api/tripsApi";
import CreateTripModal from "./CreateTripModal";
import LoadingState from "../../components/LoadingState";
import { ArrowRight, Plus } from "lucide-react";

export const MyJourneyPage = () => {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const navigate = useNavigate();

  const fetchTrips = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await tripsApi.getAll({ page: 1, limit: 50 });
      if (res.data?.data) {
        setTrips(res.data.data);
      } else if (Array.isArray(res.data)) {
        setTrips(res.data);
      }
    } catch (err) {
      console.error("Error fetching trips:", err);
      setError("Failed to retrieve your journey records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrips();
  }, []);

  const handleTripCreated = (newTrip) => {
    setTrips((prev) => [newTrip, ...prev]);
  };

  const filteredTrips = trips.filter((t) => {
    if (filterStatus === "all") return true;
    return t.status === filterStatus;
  });

  const upcomingTrip =
    filteredTrips.find(
      (t) => t.status === "planned" || t.status === "ongoing",
    ) || filteredTrips[0];

  const pastTrips = filteredTrips.filter((t) => t._id !== upcomingTrip?._id);

  return (
    <div className="bg-[#FCF9F8] text-[#1C1B1B] min-h-screen pt-32 pb-32">
      {/* ── 1. HEADER SECTION ── */}
      <header className="px-4 sm:px-8 lg:px-16 max-w-7xl mx-auto mb-14">
        <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-6 border-b border-[#DAC2B6]/30 pb-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6C2F00] block mb-2">
              PERSONAL EXPEDITIONS
            </span>
            <h1 className="font-serif text-4xl sm:text-6xl font-bold text-[#6C2F00]">
              My Journey
            </h1>
            <p className="text-sm sm:text-base text-[#54433A] mt-2">
              Your trips, your places, your stories.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="self-start md:self-auto bg-[#1C1B1B] text-white text-xs font-semibold uppercase tracking-widest px-8 py-4 rounded hover:bg-[#6C2F00] transition-colors duration-300 shadow-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Plan a New Trip</span>
          </button>
        </div>

        {/* Filters */}
        <div className="flex gap-8 mt-8 overflow-x-auto pb-3 hide-scrollbar border-b border-[#DAC2B6]/20">
          {[
            { id: "all", label: "All" },
            { id: "planned", label: "Upcoming" },
            { id: "ongoing", label: "Ongoing" },
            { id: "completed", label: "Completed" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterStatus(tab.id)}
              className={`text-xs font-semibold uppercase tracking-widest pb-3 -mb-[14px] transition-colors cursor-pointer ${
                filterStatus === tab.id
                  ? "text-[#6C2F00] border-b-2 border-[#6C2F00]"
                  : "text-[#54433A] hover:text-[#6C2F00]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* ── 2. FEATURED UPCOMING TRIP ── */}
      {loading ? (
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-16 mb-24">
          <LoadingState message="Unpacking your journey archives..." />
        </div>
      ) : error ? (
        <p className="text-center text-red-800">{error}</p>
      ) : upcomingTrip ? (
        <section className="px-4 sm:px-8 lg:px-16 max-w-7xl mx-auto mb-24">
          <div
            onClick={() => navigate(`/trips/${upcomingTrip._id}`)}
            className="relative w-full aspect-[4/3] md:aspect-[21/9] rounded overflow-hidden group cursor-pointer shadow-sm bg-[#1C1B1B]"
          >
            <PlaceImage
              images={upcomingTrip.images}
              alt={upcomingTrip.destination}
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
            />
            <div className="absolute inset-0 scrim-bottom" />
            <div className="absolute bottom-0 left-0 w-full p-8 md:p-12 flex flex-col md:flex-row md:justify-between md:items-end gap-6 text-white">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <span className="inline-block px-3 py-1 bg-white/20 backdrop-blur-md rounded text-[11px] font-semibold uppercase tracking-widest text-white border border-white/30">
                    {upcomingTrip.status || "Upcoming"}
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-widest opacity-80">
                    {upcomingTrip.startDate
                      ? `${new Date(upcomingTrip.startDate).toLocaleDateString("en-IN", { month: "short", day: "numeric" })} — ${new Date(upcomingTrip.endDate).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}`
                      : "Dates not set"}
                  </span>
                </div>
                <h2 className="font-serif text-3xl sm:text-5xl font-bold leading-tight">
                  {upcomingTrip.destination}
                </h2>
                <p className="text-sm sm:text-base opacity-90 mt-1">
                  {upcomingTrip.destinationCity || "India"}
                </p>
              </div>
              <button
                type="button"
                className="text-xs font-semibold uppercase tracking-widest flex items-center gap-2 hover:opacity-80 transition-all duration-300 group-hover:translate-x-1"
              >
                <span>View Trip</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      ) : trips.length ? (
        <p className="text-center">No trips match this filter.</p>
      ) : (
        <section className="px-4 sm:px-8 lg:px-16 max-w-7xl mx-auto mb-24 text-center py-16 bg-white/50 border border-[#DAC2B6]/30 rounded">
          <h3 className="font-serif text-2xl font-bold text-[#1C1B1B] mb-2">
            No Journeys Planned Yet
          </h3>
          <p className="text-sm text-[#54433A] mb-6">
            Embark on your next expedition across India by defining your
            destination, dates, and budget.
          </p>
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="bg-[#6C2F00] text-white px-8 py-3.5 rounded text-xs font-semibold uppercase tracking-widest hover:bg-[#8B4513] transition-colors inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Chart Your First Journey</span>
          </button>
        </section>
      )}

      {/* ── 3. PAST JOURNEYS ASYMMETRICAL GRID ── */}
      <section className="px-4 sm:px-8 lg:px-16 max-w-7xl mx-auto">
        <h3 className="font-serif text-3xl sm:text-4xl font-bold text-[#6C2F00] mb-12 border-b border-[#DAC2B6]/30 pb-4">
          Other Journeys
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8">
          {pastTrips.length > 0 ? (
            pastTrips.map((trip, idx) => {
              const isLarge = idx % 3 === 0;
              const span = isLarge
                ? "md:col-span-7 aspect-square"
                : "md:col-span-5 aspect-[4/3]";
              return (
                <div
                  key={trip._id}
                  onClick={() => navigate(`/trips/${trip._id}`)}
                  className={`${span} relative rounded overflow-hidden group cursor-pointer bg-[#1C1B1B] shadow-sm`}
                >
                  <PlaceImage
                    images={trip.images}
                    alt={trip.destination}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 scrim-bottom opacity-80" />
                  <div className="absolute bottom-0 left-0 w-full p-8 text-white">
                    <p className="text-xs font-semibold uppercase tracking-widest opacity-80 mb-2">
                      {trip.status || "Completed"}
                    </p>
                    <h4 className="font-serif text-3xl font-bold">
                      {trip.destination}
                    </h4>
                  </div>
                </div>
              );
            })
          ) : (
            <p className="md:col-span-12 text-sm text-[#54433A]">
              No other journeys yet.
            </p>
          )}
        </div>
      </section>

      {/* Create Journey Modal */}
      {isCreateModalOpen && (
        <CreateTripModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onTripCreated={handleTripCreated}
        />
      )}
    </div>
  );
};

export default MyJourneyPage;
