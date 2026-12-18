import PlaceImage from "../../components/PlaceImage";
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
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

  const fetchTrips = async () => {
    setLoading(true);
    setError(null);
    try {
      const records = [];
      let page = 1;
      while (true) {
        const { data } = await tripsApi.getAll({ page, limit: 100 });
        records.push(...(data.data || data));
        if (!data.pagination?.hasNextPage) break;
        page++;
      }
      setTrips(records);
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
    setFilterStatus("all");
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
    <div className="bg-[#FCF9F8] text-[#1C1B1B] min-h-screen pt-24 sm:pt-28 pb-16">
      {/* ── 1. HEADER SECTION ── */}
      <header className="px-4 sm:px-8 lg:px-16 max-w-7xl mx-auto mb-6">
        <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-6 border-b border-[#DAC2B6]/30 pb-8">
          <div>
            <h1 className="font-serif text-4xl sm:text-6xl font-bold text-[#6C2F00]">
              My Journey
            </h1>
            <p className="text-sm sm:text-base text-[#54433A] mt-2">
              Your trips, your places, your stories.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 items-center">
            <Link to="/plan" className="primary-action">
              Plan a trip
            </Link>
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="flex items-center gap-2 text-primary text-sm font-semibold min-h-11"
            >
              <Plus className="w-4 h-4" />
              <span>Blank trip</span>
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-4 sm:flex sm:gap-8 mt-4 border-b border-[#DAC2B6]/20">
          {[
            { id: "all", label: "All" },
            { id: "planned", label: "Upcoming" },
            { id: "ongoing", label: "Ongoing" },
            { id: "completed", label: "Completed" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={filterStatus === tab.id}
              onClick={() => setFilterStatus(tab.id)}
              className={`text-xs sm:text-sm min-h-11 font-semibold transition-colors cursor-pointer ${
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
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-16 mb-12">
          <LoadingState message="Unpacking your journey archives..." />
        </div>
      ) : error ? (
        <p className="text-center text-red-800">{error}</p>
      ) : upcomingTrip ? (
        <section className="px-4 sm:px-8 lg:px-16 max-w-7xl mx-auto mb-12">
          <Link
            to={`/trips/${upcomingTrip._id}`}
            className="relative flex items-end w-full min-h-80 md:min-h-96 rounded-2xl overflow-hidden group cursor-pointer shadow-sm bg-[#1C1B1B]"
          >
            <PlaceImage
              images={upcomingTrip.images}
              alt={upcomingTrip.destination}
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
            />
            <div className="absolute inset-0 scrim-bottom bg-black/25" />
            <div className="relative min-w-0 w-full pt-20 p-5 md:p-12 flex flex-col md:flex-row md:justify-between md:items-end gap-6 text-white">
              <div>
                <div className="flex flex-wrap items-center gap-3 mb-3">
                  <span className="inline-block px-3 py-1 bg-black/50 backdrop-blur-md rounded text-[11px] font-semibold uppercase tracking-widest text-white border border-white/30">
                    {upcomingTrip.status || "Upcoming"}
                  </span>
                  <span className="text-sm font-semibold drop-shadow-md">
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
              <span className="text-sm shrink-0 font-semibold flex items-center gap-2 hover:opacity-80 transition-all duration-300 group-hover:translate-x-1">
                <span>View Trip</span>
                <ArrowRight className="w-4 h-4" />
              </span>
            </div>
          </Link>
        </section>
      ) : trips.length ? (
        <p className="text-center">No trips match this filter.</p>
      ) : (
        <section className="px-4 sm:px-8 lg:px-16 max-w-7xl mx-auto mb-12 text-center py-16 bg-white/50 border border-[#DAC2B6]/30 rounded">
          <h3 className="font-serif text-2xl font-bold text-[#1C1B1B] mb-2">
            No Journeys Planned Yet
          </h3>
          <p className="text-sm text-[#54433A] mb-6">
            Choose a destination, dates and a budget to start planning.
          </p>
          <Link to="/plan" className="primary-action">
            Plan your first trip
          </Link>
        </section>
      )}

      {/* ── 3. PAST JOURNEYS ASYMMETRICAL GRID ── */}
      {pastTrips.length > 0 && (
        <section className="px-4 sm:px-8 lg:px-16 max-w-7xl mx-auto">
          <h3 className="font-serif text-3xl sm:text-4xl font-bold text-[#6C2F00] mb-6 border-b border-[#DAC2B6]/30 pb-4">
            Other Journeys
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {pastTrips.map((trip) => (
              <Link
                key={trip._id}
                to={"/trips/" + trip._id}
                className="relative flex items-end min-h-72 rounded-2xl overflow-hidden group bg-on-surface shadow-sm"
              >
                <PlaceImage
                  images={trip.images}
                  alt={trip.destination}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 scrim-bottom opacity-80" />
                <div className="relative min-w-0 w-full p-5 pt-16 text-white">
                  <p className="text-xs font-semibold uppercase tracking-widest opacity-80 mb-2">
                    {trip.status || "Completed"}
                  </p>
                  <h4 className="font-serif text-3xl font-bold">
                    {trip.destination}
                  </h4>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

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
