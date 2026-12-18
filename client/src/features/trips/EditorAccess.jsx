import { useState } from "react";
import { Users } from "lucide-react";
import { tripsApi } from "../../services/api/tripsApi";
import { getErrorMessage } from "../../services/api/client";
import Button from "../../components/Button";
export default function EditorAccess({ trip, onUpdate, refresh }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const link = trip.editorToken
    ? window.location.origin + "/edit-plan/" + trip.editorToken
    : "";
  async function toggle() {
    setBusy(true);
    setMessage("");
    try {
      const { data } = await tripsApi.manageEditors(trip._id, !link);
      onUpdate((prev) => ({
        ...prev,
        editorToken: data.editorToken,
        __v: data.revision,
      }));
      if (data.revision > trip.__v + 1) await refresh();
    } catch (err) {
      setMessage(getErrorMessage(err, "Could not update editor access."));
    } finally {
      setBusy(false);
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setMessage("Editor link copied.");
    } catch {
      setMessage("Select the editor link and copy it manually.");
    }
  }
  return (
    <section className="border-t border-outline-variant/60 pt-5 space-y-3">
      <h4 className="flex items-center gap-2 font-semibold">
        <Users size={19} />
        Plan together
      </h4>
      <p className="text-sm text-on-surface-variant">
        Anyone signed in with this separate link can add, edit or remove stops.
        Only send it to people you trust. Your notes, budget and reservations
        stay private.
      </p>
      {link && (
        <div className="flex gap-2">
          <input
            aria-label="Editor link"
            className="flex-1 min-w-0 text-xs rounded-xl border border-outline-variant px-3"
            readOnly
            value={link}
            onFocus={(e) => e.target.select()}
          />
          <Button size="sm" variant="outline" onClick={copy}>
            Copy
          </Button>
        </div>
      )}
      <Button
        size="sm"
        loading={busy}
        onClick={toggle}
        variant={link ? "danger" : "forest"}
      >
        {link ? "Revoke editor link" : "Create editor link"}
      </Button>
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
    </section>
  );
}
