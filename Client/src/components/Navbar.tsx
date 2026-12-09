import { Link, useNavigate } from "react-router-dom";
import { Heart, ShoppingCart } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useShop } from "../context/ShopContext";

const blackButton =
  "rounded-xl bg-ink px-5 py-2 text-sm font-semibold text-gold shadow-glow transition hover:bg-neutral-800";

export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const { cart } = useShop();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-10 border-b border-gold/40 bg-white">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-y-2 px-4 py-2">
        <Link to="/">
          <img src="/logo.png" alt="BajarX" className="h-8 w-auto sm:h-10" />
        </Link>

        <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2 text-sm sm:gap-5">
          <Link to="/products" className="text-gray-800 hover:text-gold-dark">
            Products
          </Link>

          {user?.role === "admin" && (
            <Link to="/admin" className="text-gray-800 hover:text-gold-dark">
              Admin
            </Link>
          )}

          {user && (
            <Link to="/orders" className="text-gray-800 hover:text-gold-dark">
              My orders
            </Link>
          )}

          {!loading &&
            (user ? (
              <>
                <Link
                  to="/wishlist"
                  aria-label="Wishlist"
                  className="text-gray-800 hover:text-gold-dark"
                >
                  <Heart size={20} />
                </Link>

                <Link
                  to="/cart"
                  aria-label="Cart"
                  className="relative text-gray-800 hover:text-gold-dark"
                >
                  <ShoppingCart size={20} />
                  {cart.itemCount > 0 && (
                    <span className="absolute -right-2 -top-2 rounded-full bg-ink px-1.5 text-[10px] font-bold text-gold">
                      {cart.itemCount}
                    </span>
                  )}
                </Link>

                <span className="hidden text-gray-600 sm:inline">
                  Hi, {user.name.split(" ")[0]}
                </span>

                <button onClick={handleLogout} className={blackButton}>
                  Logout
                </button>
              </>
            ) : (
              <Link to="/login" className={blackButton}>
                Login / Sign up
              </Link>
            ))}
        </div>
      </nav>
    </header>
  );
}