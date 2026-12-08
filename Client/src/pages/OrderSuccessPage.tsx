import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import Button from "../components/Button";
import { formatPrice } from "../utils/format";

export default function OrderSuccessPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const order = location.state as { id: number; totalAmount: number } | null;

  if (!order) return <Navigate to="/" replace />;

  return (
    <div className="py-10 text-center">
      <CheckCircle2 size={56} className="mx-auto text-green-600" />
      <h1 className="mt-4 text-2xl font-bold">Order placed!</h1>
      <p className="mt-2 text-gray-700">
        Your order number is <span className="font-semibold">#{order.id}</span>. Total:{" "}
        {formatPrice(order.totalAmount)}.
      </p>
      <p className="mt-1 text-sm text-gray-500">Online payment will be available soon.</p>
      <Button className="mt-6" onClick={() => navigate("/products")}>
        Continue shopping
      </Button>
    </div>
  );
}