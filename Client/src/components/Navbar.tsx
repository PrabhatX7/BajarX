import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const blackButton =
  "rounded-xl bg-ink px-5 py-2 text-sm font-semibold text-gold shadow-glow transition hover:bg-neutral-800";

export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-10 border-b border-gold/40 bg-white">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-2">
        <Link to="/">
          <img src="/logo.png" alt="BajarX" className="h-10 w-auto" />
        </Link>

        <div className="flex items-center gap-5 text-sm">
          <Link to="/products" className="text-gray-800 hover:text-gold-dark">
            Products
          </Link>

          {user?.role === "admin" && (
            <Link to="/admin" className="text-gray-800 hover:text-gold-dark">
              Admin
            </Link>
          )}

          {!loading &&
            (user ? (
              <>
                <span className="text-gray-600">Hi, {user.name.split(" ")[0]}</span>
                <button onClick={handleLogout} className={blackButton}>
                  Logout
                </button>
              </>
            ) : (
              <Link to="/login" className={blackButton}>
                Login
              </Link>
            ))}
        </div>
      </nav>
    </header>
  );
}