import apiClient, { getErrorMessage } from "../../services/api/client";
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown, CheckCircle } from "lucide-react";

export const ContactHelpPage = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  const faqs = [
    {
      q: "Getting Started",
      title: "How do I create a trip?",
      answer:
        "Choose Plan a trip, enter a city and dates, then build your itinerary. Guests can edit and print a draft. Sign in and choose Save to My Journey to keep it across devices.",
    },
    {
      q: "Trips",
      title: "Can friends help edit my trip?",
      answer:
        "Open a trip in My Journey and choose Share, then Plan together. Anyone signed in with the editor link can change itinerary stops. Share it only with people you trust. You can revoke it at any time. Reload the trip to see saved changes.",
    },
    {
      q: "Offline",
      title: "How do I use a trip without internet?",
      answer:
        "Choose Save offline on your itinerary before leaving and wait for confirmation. Open Offline trips on the same device to edit stops, estimates and notes. Reconnect to sync a saved trip or import a guest copy. Use a personal browser because clearing site data removes these copies.",
    },
    {
      q: "Bookings",
      title: "Where do I confirm a reservation?",
      answer:
        "Choose a provider under Flights, stays & transport in your itinerary or trip overview. Confirm your details and pay on their site. For saved trips, use Edit trip to add a private booking reference. Adding a stop or a reference in PackGo does not reserve a ticket.",
    },
    {
      q: "Destinations",
      title: "How do I explore destinations?",
      answer:
        "Search by place, city or state in Explore. Filter by region or tap the heart to save a place. Saved places sync to your account when signed in. Guest saves stay on this device.",
    },
    {
      q: "Account",
      title: "How do I update my profile?",
      answer:
        "Choose Profile & Settings from the account menu to update your name, email or password.",
    },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    setSendError("");
    try {
      const { data } = await apiClient.post("/contact", formData);
      if (data?.sent !== true)
        throw new Error("Message could not be sent. Please try again.");
      setSubmitted(true);
    } catch (error) {
      setSendError(
        getErrorMessage(error, "Message could not be sent. Please try again."),
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-[#FCF9F8] text-[#1C1B1B] min-h-screen">
      {/* ── 1. HERO SECTION WITH VISIBLE EDITORIAL BACKGROUND IMAGE ── */}
      <section className="relative min-h-[42svh] flex items-center px-4 sm:px-8 lg:px-16 pt-28 pb-12 overflow-hidden">
        {/* Background Image Container */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <div
            className="w-full h-full bg-cover bg-center absolute inset-0 opacity-40 transform scale-105 transition-transform duration-1000"
            style={{
              backgroundImage: `url("https://lh3.googleusercontent.com/aida-public/AB6AXuAOV-43zz_fQSzOafoR51SfV6I1RqXMZrQ9icbYKqE4SJaT1NdNcl592jB75eI1FhdJqpXK4381iSvJPz4IzqkdDkfp2W0AVrZwun8aWE1lEKtwH0mlY-VS_mCcb2Pz9rUudIBcRy-zMCBYwcldOspXp_9Jl9vPVlFpsK8EA25kXgGm8qiMcV9cxlO_SboqBFWGjW2NhXms4uFwQ9F9FUc1DnL37nRoyZaLglXwpSzX43qhtt7bQTR07g")`,
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#FCF9F8] via-[#FCF9F8]/80 to-transparent" />
        </div>

        {/* Hero Content */}
        <div className="relative z-10 max-w-7xl mx-auto w-full grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-8 space-y-4">
            <h1 className="font-serif text-4xl sm:text-6xl lg:text-7xl font-bold text-[#6C2F00] leading-tight">
              How can we help?
            </h1>
            <p className="text-lg sm:text-xl text-[#54433A] max-w-2xl font-normal leading-relaxed">
              Have a question about PackGo or your journey? We're here to help.
            </p>
          </div>
        </div>
      </section>

      {/* ── 2. MAIN CONTENT (FAQ + Editorial Form) ── */}
      <section className="px-4 sm:px-8 lg:px-16 py-20 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-24 items-start">
          {/* Left Column: FAQ */}
          <div className="lg:col-span-6">
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#6C2F00] mb-8 border-b border-[#DAC2B6]/30 pb-4">
              Help
            </h2>

            <div className="space-y-1 divide-y divide-[#DAC2B6]/30">
              {faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={idx} className="py-6 cursor-pointer">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="flex w-full justify-between items-center group cursor-pointer"
                    >
                      <span className="font-serif text-2xl font-semibold text-[#1C1B1B] group-hover:text-[#6C2F00] transition-colors">
                        {faq.q}
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 text-[#877369] group-hover:text-[#6C2F00] transition-transform duration-300 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="pt-4 text-base text-[#54433A] leading-relaxed font-sans animate-fade-in-up">
                        <strong className="text-[#1C1B1B] block mb-1">
                          {faq.title}
                        </strong>
                        <p>{faq.answer}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Editorial Contact Form */}
          <div className="lg:col-span-6 relative">
            <div className="lg:sticky lg:top-32">
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#6C2F00] mb-8 border-b border-[#DAC2B6]/30 pb-4">
                Send us a message
              </h2>

              {submitted ? (
                <div className="py-12 bg-white/70 p-8 rounded border border-[#DAC2B6]/40 text-center space-y-4 shadow-xs">
                  <div className="w-14 h-14 mx-auto rounded-full bg-[#CDEACE] text-[#2E4632] flex items-center justify-center">
                    <CheckCircle className="w-8 h-8" />
                  </div>
                  <h3 className="font-serif text-2xl font-bold text-[#1C1B1B]">
                    Message sent
                  </h3>
                  <p className="text-sm text-[#54433A] max-w-sm mx-auto">
                    Thank you, <strong>{formData.name}</strong>. Replies will go
                    to <strong>{formData.email}</strong>.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setFormData({
                        name: "",
                        email: "",
                        subject: "",
                        message: "",
                      });
                    }}
                    className="mt-6 px-8 py-3 bg-[#1C1B1B] text-white rounded text-xs font-semibold uppercase tracking-wider hover:bg-[#6C2F00] transition-colors"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div>
                    <label
                      className="text-sm font-semibold"
                      htmlFor="contact-name"
                    >
                      Name
                    </label>
                    <input
                      id="contact-name"
                      maxLength={100}
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      placeholder="Name"
                      className="w-full bg-transparent border-0 border-b border-[#DAC2B6] py-3 text-lg text-[#1C1B1B] placeholder-[#877369]/60 focus:ring-0 focus:border-[#6C2F00] transition-colors"
                    />
                  </div>

                  <div>
                    <label
                      className="text-sm font-semibold"
                      htmlFor="contact-email"
                    >
                      Email
                    </label>
                    <input
                      id="contact-email"
                      maxLength={254}
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      placeholder="Email Address"
                      className="w-full bg-transparent border-0 border-b border-[#DAC2B6] py-3 text-lg text-[#1C1B1B] placeholder-[#877369]/60 focus:ring-0 focus:border-[#6C2F00] transition-colors"
                    />
                  </div>

                  <div>
                    <label
                      className="text-sm font-semibold"
                      htmlFor="contact-subject"
                    >
                      Subject
                    </label>
                    <input
                      id="contact-subject"
                      maxLength={150}
                      type="text"
                      value={formData.subject}
                      onChange={(e) =>
                        setFormData({ ...formData, subject: e.target.value })
                      }
                      placeholder="Subject"
                      className="w-full bg-transparent border-0 border-b border-[#DAC2B6] py-3 text-lg text-[#1C1B1B] placeholder-[#877369]/60 focus:ring-0 focus:border-[#6C2F00] transition-colors"
                    />
                  </div>

                  <div>
                    <label
                      className="text-sm font-semibold"
                      htmlFor="contact-message"
                    >
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      maxLength={4000}
                      rows={4}
                      required
                      value={formData.message}
                      onChange={(e) =>
                        setFormData({ ...formData, message: e.target.value })
                      }
                      placeholder="How can we assist you?"
                      className="w-full bg-transparent border-0 border-b border-[#DAC2B6] py-3 text-lg text-[#1C1B1B] placeholder-[#877369]/60 focus:ring-0 focus:border-[#6C2F00] transition-colors resize-none"
                    />
                  </div>

                  <div className="pt-4">
                    {sendError && (
                      <p role="alert" className="mb-4 text-sm text-error">
                        {sendError}
                      </p>
                    )}
                    <button
                      disabled={sending}
                      type="submit"
                      className="bg-[#1C1B1B] text-[#FCF9F8] px-10 py-4 text-base font-normal border border-[#1C1B1B] hover:bg-[#6C2F00] hover:border-[#6C2F00] transition-all duration-300 w-full sm:w-auto text-center inline-flex items-center justify-center gap-2 group cursor-pointer"
                    >
                      <span>{sending ? "Sending…" : "Send message"}</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. FINAL CTA ── */}
      <section className="px-4 sm:px-8 lg:px-16 py-24 border-t border-[#DAC2B6]/20 text-center">
        <div className="max-w-2xl mx-auto space-y-6">
          <h2 className="font-serif text-4xl sm:text-6xl font-bold text-[#6C2F00]">
            Ready to keep exploring?
          </h2>
          <div className="pt-2">
            <Link
              to="/explore"
              className="inline-flex items-center gap-2 bg-[#1C1B1B] text-white px-10 py-4 text-base font-normal border border-[#1C1B1B] hover:bg-[#6C2F00] hover:border-[#6C2F00] transition-all duration-300 group cursor-pointer"
            >
              <span>Explore Destinations</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default ContactHelpPage;
