import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck, CheckCircle2, Circle,
  Eye, EyeOff, LockKeyhole
} from "lucide-react";
import { api } from "../../../api/client";

export function AccountActivation() {
  const [token, setToken] = useState(() => {
    const fragment = new URLSearchParams(
      window.location.hash.slice(1)
    );

    return fragment.get("token") || "";
  });

  useEffect(() => {
    window.history.replaceState(
      window.history.state,
      "",
      window.location.pathname
    );
  }, []);

  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [visible, setVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const checks = [
    ["12 to 128 characters", password.length >= 12 && password.length <= 128],
    ["One uppercase letter", /[A-Z]/.test(password)],
    ["One lowercase letter", /[a-z]/.test(password)],
    ["One number", /[0-9]/.test(password)],
    ["One special character", /[^A-Za-z0-9]/.test(password)]
  ];

  const valid = checks.every(item => item[1]) &&
    password === confirmation &&
    token.length >= 32 && token.length <= 256;

  async function submit(event) {
    event.preventDefault();

    if (!valid || saving) return;

    setSaving(true);
    setError("");

    try {
      await api.post("/auth/activate", { token, password });
      setPassword("");
      setConfirmation("");
      setSuccess(true); setToken("");


    } catch (err) {
      setError(err.response?.data?.error?.message ||
        "Activation failed. Contact your institution for assistance.");
    } finally {
      setSaving(false);
    }
  }

  const inputClass = "w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50";

  return (
    <main className="grid min-h-screen bg-slate-50 lg:grid-cols-2">
      <section className="hidden flex-col justify-center bg-slate-900 p-16 text-white lg:flex">
        <ShieldCheck size={56} className="mb-8 text-teal-400" />
        <h1 className="max-w-lg text-5xl font-bold leading-tight">
          Your education workspace starts here.
        </h1>
        <p className="mt-6 max-w-md leading-8 text-slate-300">
          Activate your EduManage account by creating a secure password.
          Institution access is managed by your authorized administrator.
        </p>
      </section>

      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="mb-6 inline-flex rounded-2xl bg-blue-50 p-4 text-blue-600">
            <LockKeyhole size={28} />
          </div>

          {success ? (
            <>
              <CheckCircle2 className="text-emerald-500" size={40} />
              <h2 className="mt-4 text-2xl font-bold">
                Account activated
              </h2>
              <p className="mt-3 text-sm leading-7 text-slate-500">
                Your password has been created. Institution portal access
                may require administrator authorization.
              </p>
              <Link to="/login"
                className="mt-6 block rounded-xl bg-blue-600 py-3 text-center font-semibold text-white">
                Continue to login
              </Link>
            </>
          ) : (
            <>
              <h2 className="text-2xl font-bold">
                Activate your account
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Create a strong password to continue.
              </p>

              {token.length < 32 || token.length > 256 ? (
                <div role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">
                  Invalid activation link. Contact your institution.
                </div>
              ) : (
                <form onSubmit={submit} className="mt-8 space-y-5">
                  <label className="block space-y-2">
                    <span className="text-sm font-semibold">Password</span>
                    <div className="relative">
                      <input required maxLength={128}
                        autoComplete="new-password"
                        type={visible ? "text" : "password"}
                        className={`${inputClass} pr-12`}
                        value={password}
                        onChange={e => setPassword(e.target.value)} />
                      <button type="button"
                        aria-label={visible ? "Hide password" : "Show password"}
                        className="absolute right-3 top-3 text-slate-500"
                        onClick={() => setVisible(v => !v)}>
                        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </label>

                  <div className="space-y-2 rounded-xl bg-slate-50 p-4">
                    {checks.map(([label, passed]) => (
                      <div key={label} className={`flex items-center gap-2 text-xs ${
                        passed ? "text-emerald-600" : "text-slate-500"
                      }`}>
                        {passed ? <CheckCircle2 size={15} /> : <Circle size={15} />}
                        {label}
                      </div>
                    ))}
                  </div>

                  <label className="block space-y-2">
                    <span className="text-sm font-semibold">
                      Confirm password
                    </span>
                    <input required type="password"
                      autoComplete="new-password"
                      maxLength={128}
                      className={inputClass}
                      value={confirmation}
                      onChange={e => setConfirmation(e.target.value)} />
                  </label>

                  {confirmation && password !== confirmation && (
                    <p className="text-xs text-red-600">
                      Passwords do not match.
                    </p>
                  )}

                  {error && (
                    <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                      {error}
                    </div>
                  )}

                  <button disabled={!valid || saving}
                    className="w-full rounded-xl bg-blue-600 py-3.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                    {saving ? "Activating..." : "Activate account"}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}
