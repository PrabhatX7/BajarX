import { Star } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import StatusBadge from "../components/StatusBadge";
import type { Order } from "../types";
import { formatDate, formatPrice } from "../utils/format";

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[] | null>(null);

  useEffect(() => {
    api<Order[]>("/orders")
      .then(setOrders)
      .catch(() => setOrders([]));
  }, []);

  if (!orders) return <p className="text-gray-500">Loading orders...</p>;

  return (
    <div>
      <h1 className="text-2xl font-bold">My orders</h1>

      {orders.length === 0 ? (
        <p className="mt-6 text-gray-600">
          You have no orders yet.{" "}
          <Link to="/products" className="text-gold-dark hover:underline">
            Browse products
          </Link>
        </p>
      ) : (
        <ul className="mt-6 space-y-4">
          {orders.map((order) => (
            <li key={order.id} className="rounded-2xl border border-gold/40 transition hover:shadow-glow">
              <Link to={`/orders/${order.id}`} className="block p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">Order #{order.id}</p>
                  <div className="flex gap-2">
                    <StatusBadge value={order.status} />
                    <StatusBadge value={order.paymentStatus} />
                  </div>
                </div>
                <p className="mt-1 text-sm text-gray-500">
                  {formatDate(order.createdAt)} · {order.items.length} item(s)
                </p>
                <p className="mt-2 font-bold">{formatPrice(order.totalAmount)}</p>
              </Link>

              {order.paymentStatus === "paid" && order.status !== "cancelled" && (
                <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-gold/30 px-4 py-3">
                  {order.items.map(
                    (item) =>
                      item.product && (
                        <Link
                          key={item.id}
                          to={`/products/${item.product.id}#reviews`}
                          className="inline-flex items-center gap-1 text-sm font-medium text-gold-dark hover:underline"
                        >
                          <Star size={14} />
                          Review {item.productName}
                        </Link>
                      )
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}