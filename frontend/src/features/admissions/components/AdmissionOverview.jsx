import { ShieldCheck } from "lucide-react";

export function AdmissionOverview() {
  return (
    <aside className="h-fit overflow-hidden rounded-3xl bg-slate-900 p-8 text-white lg:sticky lg:top-8">
          <div className="mb-8 inline-flex rounded-full bg-blue-500/20 px-3 py-1 text-xs font-semibold text-blue-200">
            ADMISSION PORTAL
          </div>

          <h1 className="text-3xl font-bold leading-tight">
            Begin your learning journey.
          </h1>

          <p className="mt-4 text-sm leading-7 text-slate-300">
            Register your interest by submitting an admission application directly to the
            institution for review.
          </p>

          <div className="mt-10 space-y-7">
            {[
              ["01", "Submit application",
                "Provide your personal and academic details."],
              ["02", "Application review",
                "The institution reviews your submitted information."],
              ["03", "Enrollment",
                "Approved applicants proceed to enrollment and account activation."]
            ].map(([number, title, description]) => (
              <div key={number} className="flex gap-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-sm font-bold">
                  {number}
                </div>
                <div>
                  <div className="font-semibold">{title}</div>
                  <p className="mt-1 text-xs leading-6 text-slate-400">
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 flex gap-3 border-t border-slate-700 pt-6 text-xs leading-6 text-slate-400">
            <ShieldCheck size={20} className="shrink-0 text-teal-400" />
            Your application is submitted to the selected institution.
          </div>
        </aside>
  );
}
