import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import Button from "../components/Button";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type { User } from "../types";

const CODE_SECONDS = 5 * 60;

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/30";

type Mode = "login" | "signup";
type Step = "form" | "code";

const formatTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export default function LoginPage() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/";

  const [mode, setMode] = useState<Mode>("login");
  const [step, setStep] = useState<Step>("form");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(CODE_SECONDS);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Count down while the code step is showing (the server deletes the code after 5 minutes)
  useEffect(() => {
    if (step !== "code") return;
    const timer = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [step]);

  // The server decides the role. Admins go to the admin area, customers go back where they were.
  const goAfterLogin = (user: User) => {
    const wantsAdminPage = from.startsWith("/admin");
    if (user.role === "admin") {
      navigate(wantsAdminPage ? from : "/admin", { replace: true });
    } else {
      navigate(wantsAdminPage ? "/" : from, { replace: true });
    }
  };

  const switchMode = (newMode: Mode) => {
    setMode(newMode);
    setError("");
  };

  // Step 1: email (+ name) and password
  const handleForm = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api(mode === "login" ? "/auth/login" : "/auth/register", {
        method: "POST",
        body: JSON.stringify(mode === "login" ? { email, password } : { name, email, password }),
      });
      setCode("");
      setSecondsLeft(CODE_SECONDS);
      setStep("code");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  // Step 2: the 6-digit code from the email
  const handleCode = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await api<User>("/auth/verify-2fa", {
        method: "POST",
        body: JSON.stringify({ code }),
      });
      setUser(user);
      goAfterLogin(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  // Google: no code needed
  const handleGoogle = async (credential?: string) => {
    if (!credential) {
      setError("Google login failed. Please try again.");
      return;
    }
    setError("");
    try {
      const user = await api<User>("/auth/google", {
        method: "POST",
        body: JSON.stringify({ credential }),
      });
      setUser(user);
      goAfterLogin(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    }
  };

  const tabClass = (active: boolean) =>
    `flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition ${
      active ? "bg-ink text-gold shadow-glow" : "text-gray-600 hover:text-gold-dark"
    }`;

  return (
    <div className="mx-auto mt-6 max-w-md rounded-2xl border border-gold/40 bg-white p-8 shadow-glow">
      {step === "form" ? (
        <>
          <h1 className="text-center text-2xl font-bold">Welcome to BajarX</h1>
          <p className="mt-1 text-center text-sm text-gray-600">
            {mode === "login" ? "Log in to your account." : "Create your account in a minute."}
          </p>

          <div className="mt-6 flex gap-1 rounded-xl bg-gray-100 p-1">
            <button type="button" onClick={() => switchMode("login")} className={tabClass(mode === "login")}>
              Log in
            </button>
            <button type="button" onClick={() => switchMode("signup")} className={tabClass(mode === "signup")}>
              Sign up
            </button>
          </div>

          <form onSubmit={handleForm} className="mt-5 space-y-4">
            {mode === "signup" && (
              <input
                type="text"
                placeholder="Full name"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
                minLength={2}
                maxLength={100}
                required
              />
            )}
            <input
              type="email"
              placeholder="Email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              required
            />
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder={mode === "signup" ? "Password (at least 8 characters)" : "Password"}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${inputClass} pr-10`}
                minLength={mode === "signup" ? 8 : undefined}
                required
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-2.5 text-gray-500 hover:text-gold-dark"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? "Please wait..." : mode === "login" ? "Continue" : "Create account"}
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-gray-400">
            <span className="h-px flex-1 bg-gray-200" />
            or
            <span className="h-px flex-1 bg-gray-200" />
          </div>

          <div className="flex justify-center">
            <GoogleLogin
              onSuccess={(response) => handleGoogle(response.credential)}
              onError={() => setError("Google login failed. Please try again.")}
            />
          </div>
        </>
      ) : (
        <form onSubmit={handleCode} className="space-y-4">
          <h1 className="text-center text-2xl font-bold">Check your email</h1>
          <p className="text-center text-sm text-gray-600">
            We sent a 6-digit code to <span className="font-semibold">{email}</span>.
          </p>
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="123456"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            className={`${inputClass} text-center text-lg tracking-widest`}
            autoFocus
            required
          />
          <p className="text-center text-xs text-gray-500">
            {secondsLeft > 0
              ? `The code expires in ${formatTime(secondsLeft)}.`
              : "This code has expired. Go back and request a new one."}
          </p>
          <Button
            type="submit"
            disabled={loading || code.length !== 6 || secondsLeft === 0}
            className="w-full"
          >
            {loading ? "Verifying..." : "Verify and continue"}
          </Button>
          <button
            type="button"
            onClick={() => {
              setStep("form");
              setCode("");
              setError("");
            }}
            className="flex w-full items-center justify-center gap-1 text-sm text-gray-600 hover:text-gold-dark"
          >
            <ArrowLeft size={16} />
            Back
          </button>
        </form>
      )}

      {error && <p className="mt-4 text-center text-sm text-red-600">{error}</p>}
    </div>
  );
}