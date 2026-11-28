import { useState } from "react";
import {
  Mail,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  AlertCircle
} from "lucide-react";

import { api } from "../../../api/client";

export function ActivationInvitation({
  instituteId,
  user,
  onBusyChange
}) {
  const [verified, setVerified] = useState(false);
  const [remarks, setRemarks] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  if (!user?.id || user.status !== "PENDING") {
    return null;
  }

  async function sendInvitation() {
    if (
      sending ||
      !verified ||
      remarks.trim().length < 10
    ) {
      return;
    }

    setSending(true);
    onBusyChange?.(true);
    setError("");
    setSuccess("");

    try {
      const response = await api.post(
        `/institutes/${instituteId}/activation-invitations/${user.id}/send`,
        {
          identityVerified: true,
          remarks: remarks.trim()
        }
      );

      setSuccess(
        response.data.message ||
        "Invitation accepted by email provider."
      );

      setVerified(false);
      setRemarks("");

    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
        "Unable to send invitation. Please try again."
      );
    } finally {
      setSending(false);
      onBusyChange?.(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">

      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-blue-50 p-3 text-blue-600">
          <Mail size={20} />
        </div>

        <div>
          <h3 className="font-semibold text-slate-900">
            Account Activation
          </h3>

          <p className="text-sm text-slate-500">
            Send a secure account activation invitation.
          </p>
        </div>
      </div>

      <div className="rounded-lg bg-slate-50 p-3">
        <p className="text-xs text-slate-500">
          Registered email
        </p>

        <p className="text-sm font-medium break-all">
          {user.email}
        </p>
      </div>

      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          checked={verified}
          disabled={sending}
          onChange={event =>
            setVerified(event.target.checked)
          }
          className="mt-1"
        />

        <span>
          I confirm that the account holder's identity
          and registered email have been verified
          against institutional records.
        </span>
      </label>

      <div>
        <label className="block text-sm font-medium mb-2">
          Verification remarks
        </label>

        <textarea
          value={remarks}
          disabled={sending}
          onChange={event =>
            setRemarks(event.target.value)
          }
          maxLength={1000}
          rows={3}
          placeholder="Describe how identity was verified..."
          className="w-full rounded-lg border border-slate-300 p-3 text-sm"
        />

        <p className="text-xs text-slate-500 mt-1">
          Minimum 10 characters.
        </p>
      </div>

      <div className="flex items-start gap-2 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
        <ShieldCheck size={18} className="shrink-0" />

        <span>
          Account activation does not automatically
          grant institution access.
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="flex gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-700"
        >
          <CheckCircle2 size={18} />
          {success}
        </div>
      )}

      <button
        type="button"
        onClick={sendInvitation}
        disabled={
          sending ||
          !verified ||
          remarks.trim().length < 10
        }
        className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {sending ? (
          <Loader2 size={17} className="animate-spin" />
        ) : (
          <Mail size={17} />
        )}

        {sending
          ? "Sending invitation..."
          : "Send activation invitation"}
      </button>

    </section>
  );
}
