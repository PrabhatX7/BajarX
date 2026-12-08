import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../components/Button";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type { User } from "../types";

const inputClass =
    "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/30";

export default function AdminLoginPage() {
    const { setUser } = useAuth();
    const navigate = useNavigate();

    const [step, setStep] = useState<"password" | "code">("password");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [code, setCode] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handlePassword = async (e: FormEvent) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            await api("/auth/admin/login", {
                method: "POST",
                body: JSON.stringify({ email, password }),
            });
            setStep("code");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Login failed");
        } finally {
            setLoading(false);
        }
    };

    const handleCode = async (e: FormEvent) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            const user = await api<User>("/auth/admin/verify-2fa", {
                method: "POST",
                body: JSON.stringify({ code }),
            });
            setUser(user);
            navigate("/admin");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Verification failed");
        } finally {
            setLoading(false);
        }
    };
    return (
        <div className="mx-auto mt-10 max-w-sm rounded-2xl border border-gold/40 p-8 shadow-sm">
            <h1 className="text-center text-2xl font-bold">Admin login</h1>

            {step === "password" ? (
                <form onSubmit={handlePassword} className="mt-6 space-y-4">
                    <input
                        type="email"
                        placeholder="Email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={inputClass}
                        required
                    />
                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={inputClass}
                        required
                    />
                    <Button type="submit" disabled={loading} className="w-full">
                        {loading ? "Checking..." : "Continue"}
                    </Button>
                </form>
            ) : (
                <form onSubmit={handleCode} className="mt-6 space-y-4">
                    <p className="text-center text-sm text-gray-600">
                        We sent a 6-digit code to your email. It expires in 5 minutes.
                    </p>
                    <input
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="123456"
                        value={code}
                        onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                        className={`${inputClass} text-center text-lg tracking-widest`}
                        required
                    />
                    <Button type="submit" disabled={loading || code.length !== 6} className="w-full">
                        {loading ? "Verifying..." : "Verify and log in"}
                    </Button>
                    <button
                        type="button"
                        onClick={() => {
                            setStep("password");
                            setCode("");
                            setError("");
                        }}
                        className="w-full text-sm text-gray-600 hover:text-gold-dark"
                    >
                        Back
                    </button>
                </form>
            )}

            {error && <p className="mt-4 text-center text-sm text-red-600">{error}</p>}
        </div>
    );
}