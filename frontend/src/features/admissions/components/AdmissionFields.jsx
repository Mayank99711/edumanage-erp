import { readable, statuses } from "../model/admission-display.js";

export function Status({ value }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
      statuses[value] || "bg-slate-100 text-slate-600"
    }`}>
      {readable(value)}
    </span>
  );
}

export function Field({ label, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-slate-700">
        {label}
      </span>
      {children}
    </label>
  );
}
