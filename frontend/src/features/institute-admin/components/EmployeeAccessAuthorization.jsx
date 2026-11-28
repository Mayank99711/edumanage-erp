import { useState } from "react";
import {
  ShieldCheck,
  Loader2,
  CheckCircle2
} from "lucide-react";

import { api } from "../../../api/client";

export function EmployeeAccessAuthorization({
  instituteId,
  employee,
  onBusyChange
}) {
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  if (
    !employee?.active ||
    employee.membership?.status !== "PENDING" ||
    employee.membership?.user?.status !== "ACTIVE"
  ) {
    return null;
  }

  async function authorize() {
    if (
      saving ||
      success ||
      remarks.trim().length < 3
    ) return;

    setSaving(true);
    onBusyChange?.(true);
    setError("");

    try {
      await api.post(
        `/institutes/${instituteId}/employee-access/${employee.id}/authorize`,
        {
          remarks: remarks.trim()
        }
      );

      setSuccess(true);
      setRemarks("");

    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
        "Unable to authorize employee access."
      );
    } finally {
      setSaving(false);
      onBusyChange?.(false);
    }
  }

  return (
      <section className="employee-authorization-panel space-y-3 rounded-xl border bg-white p-4">

        <div className="flex items-center gap-2 font-semibold">
          <ShieldCheck size={20} />
          Employee access
        </div>

        <p className="text-xs text-slate-500">
          Confirm that this employee is eligible for access. Authorizing grants institution access according to the assigned roles.
        </p>

        {success ? (
          <div role="status" className="flex gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            <CheckCircle2 size={18} />
            Access authorized. Close this dialog to refresh the employee list.
          </div>
        ) : (
          <>
            <label className="block text-sm font-medium">
              Authorization remarks

              <textarea
                value={remarks}
                maxLength={1000}
                rows={3}
                disabled={saving}
                onChange={event =>
                  setRemarks(event.target.value)
                }
                className="mt-2 w-full rounded-lg border p-3 text-sm"
                placeholder="Reason for authorizing access"
              />
            </label>

            {error && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={authorize}
              disabled={
                saving ||
                remarks.trim().length < 3
              }
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {saving && (
                <Loader2 size={16} className="animate-spin" />
              )}

              {saving
                ? "Authorizing..."
                : "Authorize employee"}
            </button>
          </>
        )}
      </section>
  );
}
