import { useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type { User } from "../types";

export default function LoginPage() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState("");

  const from = (location.state as { from?: string } | null)?.from ?? "/";

  const handleGoogle = async (credential?: string) => {
    if (!credential) {
      setError("Google login failed. Please try again.");
      return;
    }
    try {
      const user = await api<User>("/auth/google", {
        method: "POST",
        body: JSON.stringify({ credential }),
      });
      setUser(user);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    }
  };

  return (
    <div className="mx-auto mt-10 max-w-sm rounded-2xl border border-gold/40 p-8 text-center shadow-sm">
      <h1 className="text-2xl font-bold">Welcome to BajarX</h1>
      <p className="mt-2 text-sm text-gray-600">
        Sign in with Google to add to cart, use your wishlist and check out.
      </p>
      <div className="mt-6 flex justify-center">
        <GoogleLogin
          onSuccess={(response) => handleGoogle(response.credential)}
          onError={() => setError("Google login failed. Please try again.")}
        />
      </div>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
    </div>
  );
}