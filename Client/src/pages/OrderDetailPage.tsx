import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CreditCard, ImageOff } from "lucide-react";
import { api, ApiError } from "../api/client";
import Button from "../components/Button";
import StatusBadge from "../components/StatusBadge";
import type { Order } from "../types";
import { formatDate, formatPrice } from "../utils/format";

export default function OrderDetailPage() {
  const { id = "" } = useParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadOrder = useCallback(
    () =>
      api<Order>(`/orders/${id}`)
        .then((data) => {
          setOrder(data);
          setError("");
        })
        .catch((err) =>
          setError(err instanceof ApiError && err.status === 404 ? "Order not found" : "Could not load the order")
        ),
    [id]
  );

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handlePay = async () => {
    if (!order) return;
    setBusy(true);
    setError("");
    try {
      const payment = await api<{ paymentUrl: string }>("/payments/stripe/initiate", {
        method: "POST",
        body: JSON.stringify({ orderId: order.id }),
      });
      window.location.href = payment.paymentUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the payment");
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    if (!order || !window.confirm("Cancel this order?")) return;
    setBusy(true);
    setError("");
    try {
      await api(`/orders/${order.id}/cancel`, { method: "POST" });
      await loadOrder();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not cancel the order");
    } finally {
      setBusy(false);
    }
  };

  if (!order) {
    return error ? (
      <div>
        <p className="text-red-600">{error}</p>
        <Link to="/orders" className="mt-2 inline-block text-gold-dark hover:underline">
          Back to my orders
        </Link>
      </div>
    ) : (
      <p className="text-gray-500">Loading order...</p>
    );
  }

  const canPay = order.paymentStatus !== "paid" && order.status !== "cancelled";
  const canCancel = order.status === "pending" && order.paymentStatus !== "paid";

  return (
    <div className="max-w-3xl">
      <Link to="/orders" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gold-dark">
        <ArrowLeft size={16} />
        My orders
      </Link>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Order #{order.id}</h1>
        <div className="flex gap-2">
          <StatusBadge value={order.status} />
          <StatusBadge value={order.paymentStatus} />
        </div>
      </div>
      <p className="mt-1 text-sm text-gray-500">Placed on {formatDate(order.createdAt)}</p>

      <ul className="mt-6 divide-y divide-gray-200 rounded-2xl border border-gold/40">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-center gap-4 p-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-100">
              {item.product?.imageUrl ? (
                <img src={item.product.imageUrl} alt={item.productName} className="h-full w-full object-cover" />
              ) : (
                <ImageOff size={22} className="text-gray-300" />
              )}
            </div>
            <div className="flex-1">
              <p className="font-medium">{item.productName}</p>
              <p className="text-sm text-gray-500">
                {formatPrice(item.price)} × {item.quantity}
              </p>
            </div>
            <p className="font-semibold">{formatPrice(item.price * item.quantity)}</p>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex justify-between text-lg font-bold">
        <span>Total</span>
        <span>{formatPrice(order.totalAmount)}</span>
      </div>

      <div className="mt-6 rounded-2xl border border-gold/40 p-4 text-sm">
        <p className="font-semibold">Delivery details</p>
        <p className="mt-1 whitespace-pre-line text-gray-700">{order.shippingAddress}</p>
        <p className="text-gray-700">Phone: {order.phone}</p>
      </div>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      {(canPay || canCancel) && (
        <div className="mt-6 flex flex-wrap gap-3">
          {canPay && (
            <Button icon={<CreditCard size={18} />} onClick={handlePay} disabled={busy}>
              Pay with card
            </Button>
          )}
          {canCancel && (
            <Button variant="outline" onClick={handleCancel} disabled={busy}>
              Cancel order
            </Button>
          )}
        </div>
      )}
    </div>
  );
}