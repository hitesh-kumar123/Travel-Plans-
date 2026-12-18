import { Plane, BedDouble, TrainFront, ArrowUpRight } from "lucide-react";
import { travelLinks } from "../../services/travelLinks";

const categories = [
  ["Flights", Plane],
  ["Stays", BedDouble],
  ["Train & bus", TrainFront],
];

export default function TravelLinks({ trip, wide = false }) {
  const links = travelLinks(trip);
  return (
    <section
      aria-label="Booking websites"
      className="rounded-2xl border border-outline-variant/60 bg-white p-5 space-y-3"
    >
      <h3 className="font-serif text-xl font-bold">
        Flights, stays & transport
      </h3>
      <div
        className={
          wide
            ? "grid gap-x-6 md:grid-cols-3"
            : "divide-y divide-outline-variant/50"
        }
      >
        {categories.map(([label, Icon], i) => (
          <div key={label} className="py-2">
            <h4 className="flex items-center gap-2 text-sm font-semibold">
              <Icon aria-hidden size={16} />
              {label}
            </h4>
            <div className="flex flex-wrap gap-x-4">
              {links[i].map(([name, href]) => (
                <a
                  key={name}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary hover:underline"
                >
                  {name}
                  <ArrowUpRight size={14} aria-hidden />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="text-xs leading-relaxed text-on-surface-variant">
        Check dates, guests and final prices on the provider’s site. Book and
        pay there. PackGo saves your plan only.
      </p>
    </section>
  );
}
