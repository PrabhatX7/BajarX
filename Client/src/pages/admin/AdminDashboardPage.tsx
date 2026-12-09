import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Package, ShoppingBag, Users, Wallet } from "lucide-react";
import { api } from "../../api/client";
import StatusBadge from "../../components/StatusBadge";
import type { AdminStats, OrderStatus } from "../../types";
import { formatDate, formatPrice } from "../../utils/format";

const STATUS_ORDER: OrderStatus[] = ["pending", "processing", "shipped", "delivered", "cancelled"];

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<AdminStats>("/admin/stats")
      .then(setStats)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load the dashboard"));
  }, []);

  if (error) return <p className="text-red-600">{error}</p>;
  if (!stats) return <p className="text-gray-500">Loading dashboard...</p>;

  const cards = [
    { label: "Revenue (paid orders)", value: formatPrice(stats.revenue), note: `${stats.paidOrders} paid orders`, icon: Wallet },
    { label: "Orders", value: String(stats.totalOrders), note: `${stats.ordersByStatus.pending} pending`, icon: ShoppingBag },
    { label: "Customers", value: String(stats.customers), note: "registered", icon: Users },
    {
      label: "Products",
      value: String(stats.products),
      note: stats.lowStock > 0 ? `${stats.lowStock} low on stock` : "stock is healthy",
      icon: Package,
    },
  ];

  const maxDay = Math.max(...stats.dailySales.map((day) => day.total), 1);

  return (
    <div>
      <h2 className="text-xl font-semibold">Dashboard</h2>

      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-2xl border border-gold/40 p-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-gold">
                <Icon size={18} />
              </div>
              <p className="mt-3 text-xs text-gray-500">{card.label}</p>
              <p className="mt-1 text-xl font-bold">{card.value}</p>
              <p className="text-xs text-gray-500">{card.note}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-gold/40 p-4 lg:col-span-2">
          <h3 className="font-semibold">Sales, last 7 days</h3>
          <div className="mt-4 flex h-44 items-end gap-2">
            {stats.dailySales.map((day) => (
              <div key={day.date} className="flex h-full flex-1 flex-col justify-end text-center">
                <span className="text-[10px] text-gray-500">{day.total > 0 ? formatPrice(day.total) : ""}</span>
                <div
                  className="mt-1 rounded-t-md bg-ink"
                  style={{ height: `${Math.max((day.total / maxDay) * 100, day.total > 0 ? 4 : 1)}%` }}
                  title={`${day.date}: ${formatPrice(day.total)}`}
                />
                <span className="mt-1 text-xs text-gray-600">
                  {new Date(`${day.date}T00:00:00`).toLocaleDateString("en-GB", { weekday: "short" })}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-gold/40 p-4">
          <h3 className="font-semibold">Orders by status</h3>
          <ul className="mt-4 space-y-3">
            {STATUS_ORDER.map((status) => (
              <li key={status}>
                <div className="flex items-center justify-between text-sm">
                  <StatusBadge value={status} />
                  <span className="font-semibold">{stats.ordersByStatus[status]}</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-gray-100">
                  <div
                    className="h-1.5 rounded-full bg-gold"
                    style={{
                      width: `${stats.totalOrders ? (stats.ordersByStatus[status] / stats.totalOrders) * 100 : 0}%`,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-gold/40 p-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Recent orders</h3>
          <Link to="/admin/orders" className="text-sm text-gold-dark hover:underline">
            View all
          </Link>
        </div>
        {stats.recentOrders.length === 0 ? (
          <p className="mt-3 text-sm text-gray-500">No orders yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-gray-200">
            {stats.recentOrders.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <Link to={`/admin/orders/${order.id}`} className="font-semibold text-gold-dark hover:underline">
                  #{order.id}
                </Link>
                <span className="text-gray-600">{order.user?.name ?? "Deleted user"}</span>
                <span className="text-gray-500">{formatDate(order.createdAt)}</span>
                <span className="font-medium">{formatPrice(order.totalAmount)}</span>
                <span className="flex gap-2">
                  <StatusBadge value={order.status} />
                  <StatusBadge value={order.paymentStatus} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}