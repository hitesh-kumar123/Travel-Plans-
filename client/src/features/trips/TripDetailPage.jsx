import EditorAccess from "./EditorAccess";
import CreateTripModal from "./CreateTripModal";
import PlaceImage from "../../components/PlaceImage";
import React, { useState, useEffect, useCallback } from "react";
import {
  useParams,
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { tripsApi } from "../../services/api/tripsApi";
import { getErrorMessage } from "../../services/api/client";
import Button from "../../components/Button";
import Modal from "../../components/Modal";
import LoadingState from "../../components/LoadingState";
import ErrorState from "../../components/ErrorState";

import TripOverviewTab from "./tabs/TripOverviewTab";
import TripItineraryTab from "./tabs/TripItineraryTab";
import TripPlacesTab from "./tabs/TripPlacesTab";
import TripBudgetTab from "./tabs/TripBudgetTab";
import TripPackingTab from "./tabs/TripPackingTab";
import TripWeatherTab from "./tabs/TripWeatherTab";
import TripNotesTab from "./tabs/TripNotesTab";

import {
  ArrowLeft,
  Calendar,
  Share2,
  Pencil,
  Trash2,
  MapPin,
  CheckCircle,
  Copy,
  AlertTriangle,
  Globe,
} from "lucide-react";

export const TripDetailPage = () => {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Share & Delete state
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [shareError, setShareError] = useState("");
  const [sharing, setSharing] = useState(false);
  const shareLink =
    trip?.shareEnabled && trip.shareToken
      ? window.location.origin + "/share/" + trip.shareToken
      : "";
  const [copied, setCopied] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const navigate = useNavigate();

  const fetchTrip = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await tripsApi.getById(id);
      setTrip(res.data);
    } catch (err) {
      console.error("Failed to load trip:", err);
      setError("Unable to retrieve trip records. You may not have permission.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) fetchTrip();
  }, [id, fetchTrip]);

  function handleShareClick() {
    setCopied(false);
    setShareError("");
    setIsShareModalOpen(true);
  }
  async function handleCopyLink() {
    setShareError("");
    try {
      await navigator.clipboard.writeText(shareLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setShareError("Select the link and copy it manually.");
    }
  }
  async function handleToggleSharing() {
    setSharing(true);
    setShareError("");
    setCopied(false);
    try {
      const { data } = await tripsApi.toggleSharing(
        trip._id,
        !trip.shareEnabled,
      );
      setTrip((prev) => ({
        ...prev,
        __v: data.revision,
        shareEnabled: data.shareEnabled,
        shareToken: data.shareToken,
      }));
      if (data.revision > trip.__v + 1) await fetchTrip();
    } catch (err) {
      setShareError(getErrorMessage(err, "Could not update sharing."));
    } finally {
      setSharing(false);
    }
  }
  const handleDeleteTrip = async () => {
    setDeleteLoading(true);
    try {
      await tripsApi.delete(trip._id);
      navigate("/my-journey");
    } catch (err) {
      console.error("Failed to delete trip:", err);
      alert(getErrorMessage(err, "Failed to delete trip."));
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleTabChange = (tabId) => {
    setSearchParams({ tab: tabId });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FCF9F8] pt-28 pb-20">
        <LoadingState message="Unfurling journey overview..." fullPage />
      </div>
    );
  }

  if (error || !trip) {
    return (
      <div className="min-h-screen bg-[#FCF9F8] pt-28 pb-20 px-4 max-w-3xl mx-auto">
        <Link
          className="underline block text-center text-primary py-4"
          to="/offline"
        >
          Open offline trips
        </Link>
        <ErrorState
          title="Journey Not Available"
          message={error || "The requested journey could not be located."}
          onRetry={fetchTrip}
        />
      </div>
    );
  }

  const { destination, startDate, endDate, images = [] } = trip;

  const formatDate = (d) => {
    if (!d) return "";
    return new Date(d).toLocaleDateString("en-IN", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "itinerary", label: "Itinerary" },
    { id: "places", label: "Places" },
    { id: "budget", label: "Budget & Expenses" },
    { id: "packing", label: "Packing" },
    { id: "weather", label: "Weather" },
    { id: "notes", label: "Notes" },
  ];
  const activeTab =
    tabs.find((tab) => tab.id === searchParams.get("tab"))?.id || "overview";
  return (
    <div className="min-h-screen bg-[#FCF9F8] pb-24">
      {/* ── 1. CINEMATIC HERO HEADER ── */}
      <section className="relative w-full bg-[#1C1B1B] overflow-hidden">
        <PlaceImage
          images={images}
          alt={destination}
          loading="eager"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 scrim-top" />
        <div className="absolute inset-0 scrim-bottom" />

        {/* Top Back Link */}
        <div className="absolute top-24 left-4 sm:left-8 z-20">
          <Link
            to="/my-journey"
            className="inline-flex items-center space-x-2 px-3.5 min-h-11 rounded-full bg-[#1C1B1B]/70 backdrop-blur-md text-xs font-semibold text-white hover:bg-[#6C2F00] transition-colors border border-white/20"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>All Journeys</span>
          </Link>
        </div>

        {/* Hero Bottom Banner Content */}
        <div className="relative pt-44 min-h-[min(68svh,640px)] flex flex-col justify-end pb-10 sm:pb-12 px-4 sm:px-8 max-w-7xl mx-auto z-10 text-white">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2 min-w-0">
              <div className="flex items-center space-x-2 mb-2">
                <MapPin className="w-4 h-4 text-[#FFB68C]" />
                <span className="text-xs font-semibold uppercase tracking-widest text-[#FFB68C]">
                  {trip.destinationCity || "India"}
                </span>
                {trip.shareEnabled && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#CDEACE] text-[#2E4632] text-[10px] font-semibold uppercase">
                    <Globe className="w-3 h-3 mr-1" />
                    Public
                  </span>
                )}
              </div>

              <h1 className="font-serif text-3xl sm:text-6xl font-bold leading-tight drop-shadow-md">
                {destination}
              </h1>

              <div className="flex items-center space-x-2 text-xs sm:text-sm text-white/90">
                <Calendar className="w-4 h-4 mr-1" />
                <span>
                  {formatDate(startDate)} – {formatDate(endDate)}
                </span>
              </div>
            </div>

            {/* Glass-Panel Action Buttons */}
            <div className="flex flex-wrap shrink-0 items-center gap-2">
              <button
                type="button"
                className="flex min-h-11 items-center gap-2 rounded-full glass-panel-dark px-4 text-sm font-semibold text-white"
                onClick={() => setEditing(true)}
              >
                <Pencil size={15} />
                Edit
              </button>
              <button
                type="button"
                onClick={handleShareClick}
                className="flex items-center space-x-2 px-4 min-h-11 rounded-full glass-panel-dark text-white hover:bg-white hover:text-[#1C1B1B] text-xs font-semibold transition-all duration-300 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>Share</span>
              </button>

              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(true)}
                className="flex items-center space-x-2 px-4 min-h-11 rounded-full glass-panel-dark text-[#FFDAD6] hover:bg-[#BA1A1A] hover:text-white text-xs font-semibold transition-all duration-300 cursor-pointer"
                title="Delete Journey"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. STICKY SUB-NAVIGATION BAR ── */}
      <div className="sticky top-[68px] z-30 bg-[#FCF9F8]/95 backdrop-blur-md border-b border-[#DAC2B6]/40 px-4 sm:px-8 shadow-xs">
        <label className="md:hidden flex items-center gap-4 py-2 text-sm font-semibold">
          Trip section
          <select
            className="flex-1 min-h-11 px-3 rounded-lg border border-outline-variant bg-white text-primary"
            value={activeTab}
            onChange={(e) => handleTabChange(e.target.value)}
          >
            {tabs.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <div className="max-w-7xl mx-auto hidden md:flex items-center gap-5 lg:gap-8 py-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={activeTab === tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`text-sm min-h-11 font-semibold transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? "text-[#6C2F00] border-b-2 border-[#6C2F00]"
                  : "text-[#54433A] hover:text-[#1C1B1B]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── 3. ACTIVE TAB CONTENT ── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        {activeTab === "overview" && <TripOverviewTab trip={trip} />}
        {activeTab === "itinerary" && (
          <TripItineraryTab trip={trip} onTripUpdated={setTrip} />
        )}
        {activeTab === "places" && (
          <TripPlacesTab trip={trip} onTripUpdated={setTrip} />
        )}
        {activeTab === "budget" && (
          <TripBudgetTab key={trip.startDate + trip.endDate} trip={trip} />
        )}
        {activeTab === "packing" && <TripPackingTab trip={trip} />}
        {activeTab === "weather" && <TripWeatherTab trip={trip} />}
        {activeTab === "notes" && (
          <TripNotesTab trip={trip} onTripUpdated={setTrip} />
        )}
      </main>

      {/* ── SHARE MODAL ── */}
      {editing && (
        <CreateTripModal
          isOpen
          trip={trip}
          onClose={() => setEditing(false)}
          onTripCreated={setTrip}
        />
      )}
      {isShareModalOpen && (
        <Modal
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
          title="Share Journey Itinerary"
          subtitle={`Generate a public view link for your ${destination} trip.`}
        >
          <div className="space-y-6">
            <p className="text-xs text-[#54433A] leading-relaxed">
              Anyone with the link can see the destination, dates, trip status,
              activity names, times, durations and locations. Notes, budget,
              stay and transport details stay private.
            </p>

            {shareError && (
              <p role="alert" className="text-error text-sm">
                {shareError}
              </p>
            )}
            {shareLink && (
              <div className="p-3 bg-[#F6F3F2] border border-[#DAC2B6] rounded flex items-center justify-between gap-2">
                <input
                  type="text"
                  readOnly
                  aria-label="Public trip link"
                  onFocus={(e) => e.target.select()}
                  value={shareLink}
                  className="bg-transparent text-xs font-mono text-[#1C1B1B] w-full focus:outline-none"
                />
                <Button
                  variant="terracotta"
                  size="sm"
                  className="shrink-0"
                  onClick={handleCopyLink}
                >
                  {copied ? (
                    <>
                      <CheckCircle className="w-3.5 h-3.5 mr-1" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 mr-1" />
                      Copy
                    </>
                  )}
                </Button>
              </div>
            )}

            <div className="flex flex-wrap gap-3 items-center justify-between pt-4 border-t border-[#E5E2E1] text-xs">
              <span className="text-[#54433A]">
                {trip.shareEnabled
                  ? "View link is public"
                  : "Public view link off"}
              </span>
              <button
                type="button"
                disabled={sharing}
                onClick={handleToggleSharing}
                className={`px-4 min-h-11 font-semibold rounded-xl text-sm transition-colors ${
                  trip.shareEnabled
                    ? "bg-[#CDEACE] text-[#2E4632]"
                    : "bg-[#FFDAD6] text-[#BA1A1A]"
                }`}
              >
                {sharing
                  ? "Updating…"
                  : trip.shareEnabled
                    ? "Disable link"
                    : "Create public link"}
              </button>
            </div>
            <EditorAccess trip={trip} onUpdate={setTrip} refresh={fetchTrip} />
          </div>
        </Modal>
      )}

      {/* ── DELETE MODAL ── */}
      {isDeleteModalOpen && (
        <Modal
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          title="Delete Journey Record"
          subtitle="Please confirm this destructive action."
        >
          <div className="space-y-6">
            <div className="p-4 bg-[#FFDAD6]/40 border border-[#BA1A1A]/30 rounded flex items-start space-x-3 text-xs text-[#BA1A1A]">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Permanent Deletion Warning</p>
                <p className="mt-1 leading-relaxed">
                  Deleting this journey will permanently erase all associated
                  expense logs, daily itinerary activities, and packing
                  checklists.
                </p>
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-4 border-t border-[#E5E2E1]">
              <Button
                variant="outline"
                size="md"
                onClick={() => setIsDeleteModalOpen(false)}
              >
                Keep Journey
              </Button>
              <Button
                variant="danger"
                size="md"
                loading={deleteLoading}
                onClick={handleDeleteTrip}
              >
                Permanently Delete
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default TripDetailPage;
