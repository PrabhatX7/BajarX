import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function RequireAdmin() {
    const { user, loading } = useAuth();

    if (loading) return <p className="text-gray-500">Loading...</p>;

    if (!user || user.role !== "admin") {
        return <Navigate to="/admin/login" replace />;
    }
    
    return <Outlet />;
}