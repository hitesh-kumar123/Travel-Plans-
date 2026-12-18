import { Link } from "react-router-dom";

export default function Brand() {
  return (
    <Link
      to="/"
      aria-label="PackGo home"
      className="group inline-flex shrink-0 items-center gap-2"
    >
      <svg
        viewBox="0 0 36 36"
        aria-hidden="true"
        className="size-8 sm:size-9 transition-transform duration-500 group-hover:rotate-12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      >
        <circle cx="18" cy="18" r="15" />
        <path d="M18 0v6m0 24v6M0 18h6m24 0h6" />
        <path d="M26.5 9.5 21 21 9.5 26.5 15 15Z" />
        <path d="M26.5 9.5 21 21 15 15Z" fill="currentColor" />
      </svg>
      <span className="font-serif text-[1.7rem] leading-none font-bold tracking-tight italic sm:text-3xl">
        PackGo
      </span>
    </Link>
  );
}
