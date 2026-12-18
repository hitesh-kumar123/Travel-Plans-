import { useState } from "react";
import { estimate, money } from "../../services/planner";
import { Wallet, ChevronDown } from "lucide-react";
import { tripsApi } from "../../services/api/tripsApi";
import { getErrorMessage } from "../../services/api/client";
import Button from "../../components/Button";

export default function PlanCosts({ trip, onTripUpdated }) {
  const [changes, setChanges] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const planning = { ...trip.planning, ...changes };
  const { items, total, remaining, missing } = estimate({ ...trip, planning });
  const dirty = Object.keys(changes).length > 0;
  function update(key, value) {
    if (value !== "" && (!Number.isFinite(Number(value)) || Number(value) < 0))
      return;
    const updated = { [key]: value === "" ? null : Number(value) };
    if (trip._id) setChanges({ ...changes, ...updated });
    else onTripUpdated({ ...trip, planning: { ...planning, ...updated } });
  }
  async function save(e) {
    e.preventDefault();
    if (!trip._id) return;
    setSaving(true);
    setError("");
    try {
      const result = await tripsApi.update(trip._id, { planning });
      onTripUpdated(result.data);
      setChanges({});
    } catch (err) {
      setError(getErrorMessage(err, "Could not save estimates."));
    } finally {
      setSaving(false);
    }
  }
  return (
    <section className="rounded-2xl border border-outline-variant/60 bg-white p-5 space-y-4">
      <div className="flex gap-2 items-center text-primary font-semibold">
        <Wallet size={19} /> Estimated cost
      </div>
      <div>
        <p className="font-serif text-3xl font-bold">
          {money(total)}{" "}
          <span className="font-sans text-sm font-normal text-on-surface-variant">
            for {planning.travellers}{" "}
            {planning.travellers === 1 ? "person" : "people"}
          </span>
        </p>
        {trip.budget > 0 && (
          <p
            className={
              "mt-1 text-sm font-medium " +
              (remaining < 0 ? "text-error" : "text-secondary")
            }
          >
            {remaining === 0
              ? "Exactly at"
              : money(Math.abs(remaining)) +
                (remaining < 0 ? " over" : " under")}{" "}
            your {money(trip.budget)} budget
          </p>
        )}
      </div>
      <dl className="space-y-2 text-sm">
        {Object.entries(items).map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-2">
            <dt>{label}</dt>
            <dd className="font-semibold">
              {label === "Return travel" && planning.transport == null
                ? "Not included"
                : money(value)}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-xs leading-relaxed text-on-surface-variant">
        Planning estimates only. Two people per room. Check current ticket
        prices and opening hours before travel.{" "}
        {missing > 0 && "Fees unknown for " + missing + " stops and excluded."}
      </p>
      <details className="border-t border-outline-variant/50 pt-2">
        <summary className="flex items-center justify-between cursor-pointer text-primary font-semibold text-sm min-h-10">
          Adjust estimates <ChevronDown size={16} />
        </summary>
        <form onSubmit={save} className="grid gap-3 mt-2">
          {[
            ["transport", "Return travel for everyone"],
            ["room", "Per room per night"],
            ["food", "Meals per person per day"],
            ["local", "Local travel per group per day"],
          ].map(([k, label]) => (
            <label key={k} className="text-sm">
              {label} (₹)
              <input
                type="number"
                className="plan-input"
                min="0"
                step="0.01"
                required={k !== "transport"}
                placeholder={k === "transport" ? "Not included" : "0"}
                value={planning[k] ?? ""}
                onChange={(e) =>
                  update(
                    k,
                    k !== "transport" && e.target.value === ""
                      ? "0"
                      : e.target.value,
                  )
                }
              />
            </label>
          ))}
          {error && (
            <p role="alert" className="text-error">
              {error}
            </p>
          )}
          {trip._id && dirty && (
            <Button type="submit" variant="terracotta" loading={saving}>
              Save estimates
            </Button>
          )}
        </form>
      </details>
      {dirty && (
        <p className="text-sm text-primary">
          Unsaved estimates. Save changes before printing or leaving.
        </p>
      )}
    </section>
  );
}
