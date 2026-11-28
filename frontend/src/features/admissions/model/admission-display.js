

export const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

export const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50";

export const secondaryClass =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50";

export const statuses = {
  PENDING: "bg-amber-50 text-amber-700",
  UNDER_REVIEW: "bg-blue-50 text-blue-700",
  APPROVED: "bg-emerald-50 text-emerald-700",
  ACTIVE: "bg-emerald-50 text-emerald-700",
  REJECTED: "bg-red-50 text-red-700",
  SUSPENDED: "bg-amber-50 text-amber-700",
  WITHDRAWN: "bg-slate-100 text-slate-600",
  COMPLETED: "bg-indigo-50 text-indigo-700",
  ADDITIONAL_INFORMATION_REQUIRED:
    "bg-orange-50 text-orange-700"
};

export const readable = value =>
  String(value || "").replaceAll("_", " ").toLowerCase()
    .replace(/\b\w/g, c => c.toUpperCase());

export const errorMessage = error =>
  error.response?.data?.error?.message ||
  error.message ||
  "Unable to complete the request.";
