import { ActivationInvitation } from "../../activation/components/ActivationInvitation";
import { useEffect, useState } from "react";
import {
  Users, Search, Link2, RotateCcw,
  ShieldCheck, Loader2, CheckCircle2
} from "lucide-react";
import { api } from "../../../api/client";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50";

export function GuardianAccessManager({
  instituteId,
  enrollment,
  onChanged
}) {
  const base = `/institutes/${instituteId}/students`;

  const [search, setSearch] = useState("");
  const [guardians, setGuardians] = useState([]);
  const [selected, setSelected] = useState("");
  const [relationship, setRelationship] = useState("FATHER");
  const [primaryContact, setPrimaryContact] = useState(false);
  const [remarks, setRemarks] = useState("");
  const [mode, setMode] = useState("link");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError("");
    setSelected("");

    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get(
          `${base}/directory/guardians`,
          {
            params: {
              page: 1,
              limit: 30,
              ...(search.trim() ? { search: search.trim() } : {})
            }
          }
        );

        if (!cancelled) {
          setGuardians(data.items || []);
        }
      } catch (err) {
        if (!cancelled) {
          setGuardians([]);
          setError(err.response?.data?.error?.message ||
            "Unable to load guardians.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [base, search]);

  const guardian = guardians.find(item => item.id === selected);

  const alreadyLinked = (enrollment.guardians || [])
    .some(item => item.guardianId === selected && item.active !== false);

  async function submit(event) {
    event.preventDefault();

    if (!guardian || saving) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      if (mode === "link") {
        await api.post(
          `${base}/${enrollment.id}/guardians/link`,
          {
            guardianId: guardian.id,
            relationship,
            primaryContact
          }
        );
      } else if (mode === "restore") {
        await api.post(
          `${base}/${enrollment.id}/guardians/${guardian.id}/restore`,
          { remarks: remarks.trim() }
        );
      } else {
        await api.post(
          `${base}/memberships/${guardian.user.id}/reauthorize`,
          { remarks: remarks.trim() }
        );
      }

      setSuccess("Guardian access updated successfully.");
      setRemarks("");

      await onChanged?.();

    } catch (err) {
      setError(err.response?.data?.error?.message ||
        "Unable to update guardian access.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-5 rounded-2xl border border-slate-200 bg-slate-50 p-5">

      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-blue-100 p-3 text-blue-600">
          <Users size={22} />
        </div>
        <div>
          <h3 className="font-bold text-slate-900">
            Existing guardian access
          </h3>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            Manage verified guardian relationships within this institution.
          </p>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        {[
          ["link", "Link guardian", Link2],
          ["restore", "Restore link", RotateCcw],
          ["reauthorize", "Reauthorize", ShieldCheck]
        ].map(([value, label, Icon]) => (
          <button key={value}
            type="button"
            disabled={saving}
            onClick={() => {
              setMode(value);
              setError("");
              setSuccess("");
            }}
            className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-3 text-xs font-semibold ${
              mode === value
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-slate-200 bg-white text-slate-600"
            }`}>
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="space-y-4">

        <label className="block space-y-2">
          <span className="text-sm font-semibold">
            Search existing guardian
          </span>
          <div className="relative">
            <Search size={17}
              className="absolute left-3 top-3 text-slate-400" />
            <input
              className={`${inputClass} pl-9`}
              placeholder="Search by name or email"
              value={search}
              onChange={event => setSearch(event.target.value)}
            />
          </div>
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-semibold">
            Select guardian
          </span>
          <select required
            disabled={loading || saving}
            className={inputClass}
            value={selected}
            onChange={event => setSelected(event.target.value)}>
            <option value="">
              {loading ? "Loading guardians..." : "Select guardian"}
            </option>
            {guardians.map(item => (
              <option key={item.id} value={item.id}>
                {item.fullName} - {item.user?.email}
              </option>
            ))}
          </select>
        </label>

        {guardian && (
          <div className="rounded-xl border bg-white p-4 text-sm">
            <div className="font-semibold">{guardian.fullName}</div>
            <div className="mt-1 break-all text-slate-500">
              {guardian.user?.email}
            </div>
            <div className="mt-2 text-xs text-slate-500">
              Account status: {guardian.user?.status}
            </div>
          </div>
        )}

        {mode === "link" ? (
          <>
            <label className="block space-y-2">
              <span className="text-sm font-semibold">Relationship</span>
              <select className={inputClass}
                value={relationship}
                onChange={event => setRelationship(event.target.value)}>
                <option value="FATHER">Father</option>
                <option value="MOTHER">Mother</option>
                <option value="LEGAL_GUARDIAN">Legal guardian</option>
                <option value="OTHER">Other</option>
              </select>
            </label>

            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox"
                checked={primaryContact}
                onChange={event => setPrimaryContact(event.target.checked)} />
              Set as primary contact
            </label>

            {alreadyLinked && (
              <p className="text-xs text-amber-700">
                This guardian is already linked to the enrollment.
              </p>
            )}
          </>
        ) : (
          <label className="block space-y-2">
            <span className="text-sm font-semibold">
              Administrative remarks
            </span>
            <textarea required minLength={3} maxLength={1000}
              rows={3}
              className={inputClass}
              value={remarks}
              onChange={event => setRemarks(event.target.value)}
              placeholder="Explain the reason for this access change"
            />
          </label>
        )}

        {error && (
          <div role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div role="status"
            className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
            <CheckCircle2 size={18} /> {success}
          </div>
        )}

        <button type="submit"
          disabled={
            saving || loading || !selected ||
            (mode === "link" && alreadyLinked) ||
            (mode !== "link" && remarks.trim().length < 3) ||
            (mode !== "reauthorize" && enrollment.status !== "ACTIVE")
          }
          className={buttonClass}>
          {saving && <Loader2 size={16} className="animate-spin" />}
          {mode === "link" ? "Link guardian" :
            mode === "restore" ? "Restore relationship" :
              "Reauthorize membership"}
        </button>
      </form>

{guardian && alreadyLinked && enrollment.status === "ACTIVE" && (
  <ActivationInvitation
    key={guardian.user?.id}
    instituteId={instituteId}
    user={guardian.user}
  />
)}
    </section>
  );
}
