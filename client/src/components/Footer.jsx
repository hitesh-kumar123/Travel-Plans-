import Brand from "./Brand";
import React from "react";
import { Link } from "react-router-dom";

export const Footer = () => {
  return (
    <footer className="bg-[#1C1B1B] text-[#FCF9F8] pt-12 pb-9 border-t border-[#333130]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-12 gap-x-5 gap-y-9 lg:gap-12 pb-12 border-b border-[#333130]">
          {/* Brand Column */}
          <div className="col-span-2 md:col-span-5 space-y-4">
            <Brand />
            <p className="text-sm text-[#E2D4CD] font-sans leading-relaxed max-w-sm">
              Explore India, save places you love and plan each day of your
              trip.
            </p>
            <Link
              className="inline-flex text-sm text-[#FFB68C] hover:underline"
              to="/explore?tab=saved"
            >
              Saved places →
            </Link>
          </div>

          {/* Navigation Links */}
          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.15em] text-[#FFB68C]">
              Discover
            </h3>
            <ul className="space-y-3 text-sm text-[#E2D4CD]">
              <li>
                <Link
                  to="/explore"
                  className="hover:text-white transition-colors"
                >
                  All Destinations
                </Link>
              </li>
              <li>
                <Link
                  to="/explore?tab=experiences"
                  className="hover:text-white transition-colors"
                >
                  Cultural Experiences
                </Link>
              </li>
              <li>
                <Link
                  to="/how-it-works"
                  className="hover:text-white transition-colors"
                >
                  How It Works
                </Link>
              </li>
              <li>
                <Link
                  to="/tools"
                  className="hover:text-white transition-colors"
                >
                  Travel Tools
                </Link>
              </li>
            </ul>
          </div>

          {/* Account / Journeys */}
          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.15em] text-[#FFB68C]">
              Journeys
            </h3>
            <ul className="space-y-3 text-sm text-[#E2D4CD]">
              <li>
                <Link
                  to="/my-journey"
                  className="hover:text-white transition-colors"
                >
                  My Journeys
                </Link>
              </li>
              <li>
                <Link
                  to="/profile"
                  className="hover:text-white transition-colors"
                >
                  Account Settings
                </Link>
              </li>
              <li>
                <Link
                  to="/contact"
                  className="hover:text-white transition-colors"
                >
                  Help & Support
                </Link>
              </li>
            </ul>
          </div>

          {/* Editorial Note / Philosophy */}
          <div className="col-span-2 md:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.15em] text-[#FFB68C]">
              Slow Travel
            </h3>
            <p className="text-sm text-[#E2D4CD] leading-relaxed">
              Leave time for the unexpected. Walk a little further, ask a local
              and give each place room to surprise you.
            </p>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-[#B8A79E] space-y-4 sm:space-y-0">
          <div>
            &copy; {new Date().getFullYear()} PackGo. All rights reserved.
          </div>
          <div className="flex items-center space-x-6">
            <Link
              to="/contact"
              className="hover:text-[#FCF9F8] transition-colors"
            >
              Contact
            </Link>
            <Link
              to="/how-it-works"
              className="hover:text-[#FCF9F8] transition-colors"
            >
              Philosophy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
