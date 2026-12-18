import { orderStops } from "../../../services/planner";
import TravelLinks from "../TravelLinks";
import PlaceImage from "../../../components/PlaceImage";
import { Clock, Building, Plane } from "lucide-react";

export const TripOverviewTab = ({ trip }) => {
  const {
    destination,
    startDate,
    endDate,
    budget,
    activities = [],
    accommodation,
    transportation,
  } = trip;

  const calculateDays = () => {
    if (!startDate || !endDate) return "Dates not set";
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return `${diffDays} Day${diffDays > 1 ? "s" : ""}`;
  };

  const nextActivity = [...activities].sort(orderStops)[0];
  return (
    <div className="space-y-12">
      {/* ── 1. WELCOME & SNAPSHOT METRICS BAR ── */}
      <section className="space-y-6">
        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#1C1B1B]">
          Trip overview
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6 py-5 border border-[#DAC2B6]/40 bg-[#FFFFFF] px-4 sm:px-6 rounded-2xl shadow-xs">
          <div>
            <p className="text-sm font-medium text-on-surface-variant mb-1">
              Duration
            </p>
            <p className="font-serif text-lg sm:text-2xl font-bold text-[#1C1B1B]">
              {calculateDays()}
            </p>
          </div>

          <div>
            <p className="text-sm font-medium text-on-surface-variant mb-1">
              Budget
            </p>
            <p className="font-serif text-lg sm:text-2xl font-bold text-[#1C1B1B]">
              ₹{Number(budget || 0).toLocaleString("en-IN")}
            </p>
          </div>

          <div>
            <p className="text-sm font-medium text-on-surface-variant mb-1">
              Activities
            </p>
            <p className="font-serif text-lg sm:text-2xl font-bold text-[#1C1B1B]">
              {activities.length}
            </p>
          </div>

          <div>
            <p className="text-sm font-medium text-on-surface-variant mb-1">
              Status
            </p>
            <p className="font-serif text-lg sm:text-2xl font-bold text-[#6C2F00] capitalize">
              {trip.status || "Planned"}
            </p>
          </div>
        </div>
      </section>

      <TravelLinks trip={trip} wide />
      {/* ── 2. NEXT UP HIGHLIGHT CARD ── */}
      <section className="bg-[#F6F3F2] p-5 sm:p-8 rounded border border-[#DAC2B6]/40 shadow-xs">
        <div className="flex items-center space-x-2 mb-4 text-[#6C2F00]">
          <Clock className="w-4 h-4" />
          <span className="text-xs font-semibold uppercase tracking-widest">
            First activity
          </span>
        </div>

        <div className="flex flex-col md:flex-row gap-6 md:items-center justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#877369]">
              {nextActivity?.date
                ? new Date(nextActivity.date).toLocaleDateString("en-IN", {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                  })
                : "Upcoming Milestone"}
              {nextActivity?.time && " · " + nextActivity.time}
            </p>
            <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#1C1B1B]">
              {nextActivity?.name || `Explore ${destination}`}
            </h3>
            <p className="text-xs sm:text-sm text-[#54433A] max-w-xl leading-relaxed">
              {nextActivity?.notes ||
                "Add activities and notes in your itinerary."}
            </p>
          </div>

          <div className="w-full md:w-56 h-36 rounded overflow-hidden shrink-0 shadow-sm bg-[#1C1B1B]">
            <PlaceImage
              images={trip.images}
              alt={destination}
              className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
            />
          </div>
        </div>
      </section>

      {/* ── 3. LOGISTICS (Accommodation & Transit) ── */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Accommodation */}
        <div className="bg-[#FFFFFF] p-5 sm:p-8 border border-[#DAC2B6]/40 rounded-2xl shadow-xs space-y-4">
          <div className="flex items-center space-x-2 text-[#6C2F00]">
            <Building className="w-5 h-5" />
            <h4 className="font-serif text-xl font-bold text-[#1C1B1B]">
              Accommodation
            </h4>
          </div>

          <div className="text-xs space-y-2 text-[#54433A] pt-2 border-t border-[#F0EDED]">
            <p>
              <span className="text-[#877369] uppercase font-semibold block text-[10px]">
                Stay
              </span>
              <strong className="text-sm text-[#1C1B1B]">
                {accommodation?.name || "No stay added"}
              </strong>
            </p>
            {accommodation?.bookingRef && (
              <p>Booking reference · {accommodation.bookingRef}</p>
            )}
            {accommodation?.address && (
              <p>
                <span className="text-[#877369] uppercase font-semibold block text-[10px]">
                  Address
                </span>
                {accommodation.address}
              </p>
            )}
          </div>
        </div>

        {/* Transit */}
        <div className="bg-[#FFFFFF] p-5 sm:p-8 border border-[#DAC2B6]/40 rounded-2xl shadow-xs space-y-4">
          <div className="flex items-center space-x-2 text-[#6C2F00]">
            <Plane className="w-5 h-5" />
            <h4 className="font-serif text-xl font-bold text-[#1C1B1B]">
              Transport
            </h4>
          </div>

          <div className="text-xs space-y-2 text-[#54433A] pt-2 border-t border-[#F0EDED]">
            <p>
              <span className="text-[#877369] uppercase font-semibold block text-[10px]">
                Travel mode
              </span>
              <strong className="text-sm text-[#1C1B1B]">
                {transportation?.type || "No transport added"}
              </strong>
            </p>
            {transportation?.bookingRef && (
              <p>Booking reference · {transportation.bookingRef}</p>
            )}
            {transportation?.departureTime && (
              <p>
                <span className="text-[#877369] uppercase font-semibold block text-[10px]">
                  Departure Schedule
                </span>
                {new Date(transportation.departureTime).toLocaleDateString(
                  "en-IN",
                  {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  },
                )}
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default TripOverviewTab;
