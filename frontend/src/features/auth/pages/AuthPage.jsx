import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  GraduationCap,
  ArrowRight,
  Eye,
  EyeOff,
  ShieldCheck
} from "lucide-react";

import { useAuth } from "../../../app/providers/AuthContext";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";

export function AuthPage({ mode = "login" }) {
  const isRegister = mode === "register";
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event) {
    event.preventDefault();

    if (busy) return;

    setBusy(true);
    setError("");
    setMessage("");

    const form = Object.fromEntries(
      new FormData(event.currentTarget)
    );

    try {
      if (isRegister) {
        if (form.password !== form.confirmPassword) {
          throw new Error("Passwords do not match.");
        }

        const result = await register({
          fullName: form.fullName,
          email: form.email,
          password: form.password
        });

        setMessage(result.message);
        event.target.reset();
      } else {
        const user = await login({
          email: form.email,
          password: form.password
        });

        navigate(
          user.platformRole === "SUPER_ADMIN"
            ? "/super-admin"
            : "/workspaces",
          { replace: true }
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
        err.message ||
        "Unable to complete the request."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="edu-auth-surface grid min-h-screen bg-white lg:grid-cols-2">

      <aside className="relative hidden overflow-hidden bg-slate-950 p-16 text-white lg:flex lg:flex-col lg:justify-between">

        <div className="absolute inset-0 bg-gradient-to-br from-blue-950 via-slate-950 to-teal-950" />

        <div className="relative">
          <Link
            to="/"
            className="flex items-center gap-3 text-2xl font-bold text-white no-underline"
          >
            <GraduationCap size={36} />
            EduManage
          </Link>
        </div>

        <div className="relative">
          <h1 className="text-6xl font-bold leading-tight">
            Education.
            <br />
            <span className="text-teal-400">
              Connected.
            </span>
          </h1>

          <p className="mt-6 max-w-md text-lg leading-8 text-slate-300">
            One platform for institutions, educators,
            students and their learning journeys.
          </p>
        </div>

        <div className="relative flex items-center gap-3 text-sm text-slate-300">
          <ShieldCheck className="text-teal-400" />
          Secure account access
        </div>
      </aside>

      <main className="flex items-center justify-center px-6 py-12">

        <div className="w-full max-w-md">

          <Link
            to="/"
            className="mb-10 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 no-underline"
          >
            <GraduationCap />
            Back to EduManage
          </Link>

          <h2 className="text-4xl font-bold text-slate-900">
            {isRegister ? "Student registration" : "Welcome back"}
          </h2>

          <p className="mb-8 mt-3 text-slate-500">
            {isRegister
              ? "Start your education journey."
              : "Sign in to access your workspace."}
          </p>

          <form onSubmit={submit} className="space-y-5">

            {isRegister && (
              <label className="block text-sm font-semibold">
                Full name
                <Input
                  name="fullName"
                  required
                  minLength={2}
                  maxLength={100}
                  autoComplete="name"
                  className="mt-2"
                />
              </label>
            )}

            <label className="block text-sm font-semibold">
              Email address
              <Input
                name="email"
                type="email"
                required
                autoComplete="email"
                className="mt-2"
              />
            </label>

            <label className="block text-sm font-semibold">
              Password

              <div className="relative mt-2">
                <Input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={isRegister ? 12 : 1}
                  maxLength={128}
                  autoComplete={
                    isRegister ? "new-password" : "current-password"
                  }
                  className="pr-12"
                />

                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-slate-500"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            {isRegister && (
              <label className="block text-sm font-semibold">
                Confirm password
                <Input
                  name="confirmPassword"
                  type="password"
                  required
                  minLength={12}
                  autoComplete="new-password"
                  className="mt-2"
                />
              </label>
            )}

            {!isRegister && <div className="text-right"><Link to="/forgot-password" className="text-sm font-semibold text-blue-600">Forgot password?</Link></div>}
            {error && (
              <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            {message && (
              <div role="status" className="rounded-xl bg-teal-50 p-4 text-sm text-teal-800">
                {message}
              </div>
            )}

            <Button
              type="submit"
              disabled={busy}
              className="w-full"
              size="lg"
            >
              {busy
                ? "Please wait..."
                : isRegister
                  ? "Register"
                  : "Sign in"}

              <ArrowRight size={18} />
            </Button>
          </form>

          <p className="mt-7 text-center text-sm text-slate-500">
            {isRegister ? "Already registered?" : "New to EduManage?"}
            {" "}
            <Link
              to={isRegister ? "/login" : "/explore"}
              className="font-semibold text-blue-600"
            >
              {isRegister ? "Sign in" : "Find an institution"}
            </Link>
          </p>

        </div>
      </main>
    </div>
  );
}
