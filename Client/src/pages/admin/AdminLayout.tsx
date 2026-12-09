import { NavLink, Outlet } from "react-router-dom";

const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-4 py-2 text-sm font-medium transition ${isActive ? "bg-ink text-gold" : "text-gray-700 hover:bg-amber-50"
    }`;

export default function AdminLayout() {
    return (
        <div>
            <nav className="flex flex-wrap gap-2 border-b border-gold/40 pb-3">
                <NavLink to="/admin/products" className={linkClass}>
                    Products
                </NavLink>
                <NavLink to="/admin/categories" className={linkClass}>
                    Categories
                </NavLink>
                <NavLink to="/admin/orders" className={linkClass}>
                    Orders
                </NavLink>
                <NavLink to="/admin/customers" className={linkClass}>
                    Customers
                </NavLink>
                <NavLink to="/admin/reviews" className={linkClass}>
                    Reviews
                </NavLink>
                <NavLink to="/admin" end className={linkClass}>
  Dashboard
</NavLink>
            </nav>

            <div className="mt-6">
                <Outlet />
            </div>
        </div>
    );
}