import { NavLink, Outlet } from "react-router-dom";

const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-4 py-2 text-sm font-medium transition ${isActive ? "bg-ink text-gold" : "text-gray-700 hover:bg-amber-50"
    }`;

export default function AdminLayout() {
    return (
        <div>
            <h1 className="text-2xl font-bold"></h1>

            <nav className="mt-4 flex gap-2 border-b border-gold/40 p-3">
                <NavLink to="/admin/products" className={linkClass} >
                    Products
                </NavLink>

                <NavLink to="/admin/categories" className={linkClass}>
                    Categories
                </NavLink>
            </nav>

            <div className="mt-6">
                <Outlet />
            </div>
        </div>
    )
}