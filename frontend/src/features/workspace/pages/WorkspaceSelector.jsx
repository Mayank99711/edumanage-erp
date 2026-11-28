import {isSpecializedMembership} from "../../hierarchy/model/membership.js";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import {
  Building2, GraduationCap, Users,
  ShieldCheck, ArrowRight, LogOut
} from "lucide-react";
import { useAuth } from "../../../app/providers/AuthContext";

export function WorkspaceSelector() {
  const { user, memberships, logout } = useAuth();
  const [params] = useSearchParams();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const available = (memberships || []).filter(
    item => item.status === "ACTIVE"
  );

  function destination(item) {
    if (isSpecializedMembership(item) && ["INSTITUTE_ADMIN","EMPLOYEE","TEACHER","STUDENT"].includes(item.role)) return `/hierarchy/${item.instituteId}`;
    if (item.role === "INSTITUTE_ADMIN") {
      return `/institute-admin/${item.instituteId}`;
    }

    if (["STUDENT", "PARENT"].includes(item.role)) {
      return `/portal/${item.instituteId}`;
    }

    if (item.role === "EMPLOYEE") return `/employee/${item.instituteId}`;
    return "/account";
  }

  if (user.platformRole !== "SUPER_ADMIN" && available.length === 1 && !params.has("choose") && ["INSTITUTE_ADMIN","STUDENT","PARENT","EMPLOYEE","TEACHER"].includes(available[0].role)) {
    return <Navigate to={destination(available[0])} replace />;
  }

  return (
    <main className="edu-portal-surface edu-selector-surface min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-600 p-3 text-white">
              <GraduationCap size={24} />
            </div>
            <span className="text-xl font-bold">EduManage</span>
          </div>

          <button
            onClick={async () => {
              await logout();
              window.location.assign("/login");
            }}
            className="flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium">
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-12">
        <section className="rounded-3xl bg-slate-900 p-8 text-white lg:p-12">
          <div className="text-xs font-semibold uppercase tracking-widest text-teal-300">
            Your education ecosystem
          </div>
          <h1 className="mt-4 text-3xl font-bold lg:text-4xl">
            Welcome, {user.fullName}
          </h1>
          <p className="mt-3 text-sm leading-7 text-slate-300">
            Select an authorized institution workspace to continue.
          </p>
        </section>

        <div className="mb-6 mt-10 flex items-center justify-between">
          <h2 className="text-xl font-bold">Your workspaces</h2>
          <span className="text-sm text-slate-500">
            {available.length} active memberships
          </span>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">

          {user.platformRole === "SUPER_ADMIN" && (
            <Link to="/super-admin"
              className="rounded-2xl border bg-white p-6 shadow-sm transition hover:border-blue-400 hover:shadow-md">
              <ShieldCheck size={30} className="text-blue-600" />
              <h3 className="mt-5 text-lg font-bold">Platform administration</h3>
              <p className="mt-2 text-sm text-slate-500">
                Super Admin workspace
              </p>
              <div className="mt-6 flex items-center justify-between text-sm font-semibold text-blue-600">
                Open workspace <ArrowRight size={18} />
              </div>
            </Link>
          )}

          {available.map(item => (
            <Link key={item.id}
              to={destination(item)}
              className="rounded-2xl border bg-white p-6 shadow-sm transition hover:border-blue-400 hover:shadow-md">
              <div className="flex items-center justify-between">
                <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                  {item.role === "PARENT"
                    ? <Users size={25} />
                    : <Building2 size={25} />}
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  Active
                </span>
              </div>

              <h3 className="mt-5 text-lg font-bold">
                {item.institute?.name || "Institution"}
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                {item.role.replaceAll("_", " ")}
              </p>

              <div className="mt-6 flex items-center justify-between border-t pt-5 text-sm font-semibold text-blue-600">
                Open workspace <ArrowRight size={18} />
              </div>
            </Link>
          ))}
        </div>

        {!available.length && user.platformRole !== "SUPER_ADMIN" && (
          <div className="rounded-2xl border bg-white p-12 text-center">
            <Building2 size={40} className="mx-auto text-slate-300" />
            <h3 className="mt-4 font-semibold">
              No active institution memberships
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Contact your institution administrator for access.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
