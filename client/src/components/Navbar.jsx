import Brand from "./Brand";
import { useSavedPlaces } from "../features/destinations/useSavedPlaces";
import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  Menu,
  X,
  Heart,
  User,
  LogOut,
  ChevronDown,
  CloudOff,
} from "lucide-react";

export const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const [offline, setOffline] = useState(!navigator.onLine);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const { ids } = useSavedPlaces();
  const headerRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  const isHome =
    location.pathname === "/" && !mobileMenuOpen && !userDropdownOpen;
  const savedPage =
    location.pathname === "/explore" &&
    new URLSearchParams(location.search).get("tab") === "saved";
  useEffect(() => {
    setMobileMenuOpen(false);
    setUserDropdownOpen(false);
  }, [location]);
  useEffect(() => {
    if (!mobileMenuOpen && !userDropdownOpen) return;
    const dismiss = (e) => {
      if (
        e.type === "keydown"
          ? e.key === "Escape"
          : !headerRef.current?.contains(e.target)
      ) {
        setMobileMenuOpen(false);
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener("keydown", dismiss);
    document.addEventListener("pointerdown", dismiss);
    return () => {
      document.removeEventListener("keydown", dismiss);
      document.removeEventListener("pointerdown", dismiss);
    };
  }, [mobileMenuOpen, userDropdownOpen]);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 30) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };
    window.addEventListener("scroll", handleScroll);
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogout = () => {
    logout();
    setUserDropdownOpen(false);
    navigate("/");
  };

  const navClasses = isHome
    ? scrolled
      ? "bg-[#FCF9F8]/90 backdrop-blur-md border-b border-[#DAC2B6]/40 text-[#1C1B1B] py-3 shadow-xs"
      : "bg-transparent text-white py-5"
    : "bg-[#FCF9F8]/95 backdrop-blur-md border-b border-[#DAC2B6]/50 text-[#1C1B1B] py-3 shadow-xs";

  const linkColor =
    isHome && !scrolled
      ? "text-white/90 hover:text-white"
      : "text-[#54433A] hover:text-[#6C2F00]";
  const activeLinkColor =
    isHome && !scrolled
      ? "text-white font-bold border-b-2 border-white"
      : "text-[#6C2F00] font-bold border-b-2 border-[#6C2F00]";

  return (
    <header
      ref={headerRef}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${navClasses}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        <Brand />

        {/* Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-5 lg:gap-8">
          <Link
            to="/plan"
            className={
              "text-sm font-semibold pb-1 " +
              (location.pathname === "/plan" ? activeLinkColor : linkColor)
            }
          >
            Plan a trip
          </Link>
          <Link
            to="/explore"
            className={`text-sm font-semibold tracking-wide transition-colors pb-1 ${
              (location.pathname.startsWith("/explore") && !savedPage) ||
              location.pathname.startsWith("/destinations")
                ? activeLinkColor
                : linkColor
            }`}
          >
            Explore
          </Link>

          {isAuthenticated ? (
            <>
              <Link
                to="/my-journey"
                className={`text-sm font-semibold tracking-wide transition-colors pb-1 ${
                  location.pathname.startsWith("/my-journey") ||
                  location.pathname.startsWith("/trips")
                    ? activeLinkColor
                    : linkColor
                }`}
              >
                My Journey
              </Link>
              <Link
                to="/tools"
                className={`text-sm font-semibold tracking-wide transition-colors pb-1 ${
                  location.pathname === "/tools" ? activeLinkColor : linkColor
                }`}
              >
                Travel Tools
              </Link>
            </>
          ) : (
            <Link
              to="/how-it-works"
              className={`text-sm font-semibold tracking-wide transition-colors pb-1 ${
                location.pathname === "/how-it-works"
                  ? activeLinkColor
                  : linkColor
              }`}
            >
              How It Works
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2 sm:gap-4">
          <Link
            to="/offline"
            title="Offline trips"
            aria-label="Offline trips"
            className="grid place-items-center size-11 rounded-full hover:bg-current/10"
          >
            <CloudOff size={19} />
          </Link>
          <Link
            to="/explore?tab=saved"
            aria-label={`Saved places (${ids.length})`}
            title="Saved places"
            className="relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-current/10"
          >
            <Heart
              className={`size-5 ${savedPage ? "fill-current text-primary" : ""}`}
            />
            {ids.length > 0 && (
              <span className="absolute top-0 right-0 flex min-w-4 h-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] text-white">
                {ids.length}
              </span>
            )}
          </Link>
          <div className="hidden lg:flex items-center">
            {isAuthenticated ? (
              <div className="relative">
                <button
                  type="button"
                  aria-expanded={userDropdownOpen}
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className={`flex items-center space-x-2 text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors ${
                    isHome && !scrolled
                      ? "border-white/30 text-white hover:bg-white/10"
                      : "border-[#DAC2B6] text-[#1C1B1B] hover:bg-[#F6F3F2]"
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span className="max-w-[120px] truncate">
                    {user?.name || "Traveler"}
                  </span>
                  <ChevronDown className="w-3 h-3 opacity-60" />
                </button>

                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-[#FFFFFF] border border-[#DAC2B6] rounded-md shadow-lg py-1.5 text-xs text-[#1C1B1B] z-50">
                    <div className="px-4 py-2 border-b border-[#F0EDED]">
                      <p className="font-bold truncate">{user?.name}</p>
                      <p className="text-[11px] text-[#877369] truncate">
                        {user?.email}
                      </p>
                    </div>
                    <Link
                      to="/profile"
                      onClick={() => setUserDropdownOpen(false)}
                      className="block px-4 py-2 text-[#54433A] hover:bg-[#F6F3F2] transition-colors"
                    >
                      Profile & Settings
                    </Link>
                    <Link
                      to="/my-journey"
                      onClick={() => setUserDropdownOpen(false)}
                      className="block px-4 py-2 text-[#54433A] hover:bg-[#F6F3F2] transition-colors"
                    >
                      My Journeys
                    </Link>
                    <Link
                      to="/tools"
                      onClick={() => setUserDropdownOpen(false)}
                      className="block px-4 py-2 text-[#54433A] hover:bg-[#F6F3F2] transition-colors"
                    >
                      Travel Tools
                    </Link>
                    <div className="border-t border-[#F0EDED] mt-1 pt-1">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full text-left px-4 py-2 text-[#BA1A1A] hover:bg-[#FFDAD6]/40 transition-colors flex items-center"
                      >
                        <LogOut className="w-3.5 h-3.5 mr-2" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center space-x-5">
                <Link
                  to="/login"
                  className={`text-sm font-semibold tracking-wide transition-colors ${
                    isHome && !scrolled
                      ? "text-white/90 hover:text-white"
                      : "text-[#1C1B1B] hover:text-[#6C2F00]"
                  }`}
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className={`px-5 py-3 rounded-xl text-sm font-semibold tracking-wide transition-all transform hover:-translate-y-0.5 shadow-sm ${
                    isHome && !scrolled
                      ? "bg-[#FFFFFF] text-[#1C1B1B] hover:bg-[#F6F3F2]"
                      : "bg-[#6C2F00] text-white hover:bg-[#8B4513]"
                  }`}
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <div className="flex lg:hidden items-center">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={`p-2.5 rounded-lg ${
                isHome && !scrolled ? "text-white" : "text-[#1C1B1B]"
              }`}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>
      </div>

      {offline && (
        <Link
          className="absolute left-0 top-full w-full text-center text-xs font-medium text-white bg-secondary p-1"
          to="/offline"
        >
          You are offline · Open saved trips
        </Link>
      )}
      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden max-h-[calc(100dvh-70px)] overflow-auto bg-[#FCF9F8] border-b border-[#DAC2B6] px-6 py-6 space-y-4 shadow-xl text-[#1C1B1B]">
          <Link
            to="/explore"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-semibold uppercase tracking-wider text-[#54433A] py-1"
          >
            Explore India
          </Link>
          <Link
            to="/plan"
            className="block text-sm font-semibold uppercase tracking-wider text-primary py-1"
          >
            Plan a trip
          </Link>

          {isAuthenticated ? (
            <>
              <Link
                to="/my-journey"
                onClick={() => setMobileMenuOpen(false)}
                className="block text-sm font-semibold uppercase tracking-wider text-[#54433A] py-1"
              >
                My Journey
              </Link>
              <Link
                to="/tools"
                onClick={() => setMobileMenuOpen(false)}
                className="block text-sm font-semibold uppercase tracking-wider text-[#54433A] py-1"
              >
                Travel Tools
              </Link>
              <Link
                to="/profile"
                onClick={() => setMobileMenuOpen(false)}
                className="block text-sm font-semibold uppercase tracking-wider text-[#54433A] py-1"
              >
                Profile & Settings
              </Link>
              <div className="pt-4 border-t border-[#E5E2E1]">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="w-full py-2.5 text-center text-sm font-semibold tracking-wide bg-[#FFDAD6] text-[#BA1A1A] rounded"
                >
                  Sign Out
                </button>
              </div>
            </>
          ) : (
            <>
              <Link
                to="/how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="block text-sm font-semibold uppercase tracking-wider text-[#54433A] py-1"
              >
                How It Works
              </Link>
              <div className="pt-4 border-t border-[#E5E2E1] flex flex-col space-y-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full py-2.5 text-center text-sm font-semibold tracking-wide border border-[#DAC2B6] rounded text-[#1C1B1B]"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full py-2.5 text-center text-sm font-semibold tracking-wide bg-[#6C2F00] text-white rounded"
                >
                  Get Started
                </Link>
              </div>
            </>
          )}
        </div>
      )}
    </header>
  );
};

export default Navbar;
