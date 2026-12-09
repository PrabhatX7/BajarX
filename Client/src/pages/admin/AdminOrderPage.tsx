import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import Button from "../../components/Button";
import StatusBadge from "../../components/StatusBadge";
import type { AdminOrderList } from "../../types";
import { formatDate, formatPrice } from "../../utils/format";

const STATUS_FILTERS = ["", "pending", "processing", "shipped", "delivered", "cancelled"];

export default function AdminOrdersPage() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AdminOrderList | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    const query = new URLSearchParams({ page: String(page) });
    if (status) query.set("status", status);

    api<AdminOrderList>(`/admin/orders?${query}`)
      .then((result) => {
        if (!ignore) {
          setData(result);
          setError("");
        }
      })
      .catch((err) => {
        if (!ignore) setError(err instanceof Error ? err.message : "Could not load orders");
      });

    return () => {
      ignore = true;
    };
  }, [status, page]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Orders</h2>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-gold"
        >
          {STATUS_FILTERS.map((value) => (
            <option key={value} value={value}>
              {value === "" ? "All statuses" : value[0].toUpperCase() + value.slice(1)}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      {!data ? (
        !error && <p className="mt-6 text-gray-500">Loading orders...</p>
      ) : data.orders.length === 0 ? (
        <p className="mt-6 text-gray-500">No orders found.</p>
      ) : (
        <>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-gold/40">
            <table className="w-full text-left text-sm">
              <thead className="bg-amber-50 text-xs uppercase text-gray-600">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.orders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-4 py-3">
                      <Link to={`/admin/orders/${order.id}`} className="font-semibold text-gold-dark hover:underline">
                        #{order.id}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{order.user?.name ?? "Deleted user"}</p>
                      <p className="text-xs text-gray-500">{order.user?.email}</p>
                    </td>
                    <td className="px-4 py-3">{order.itemCount}</td>
                    <td className="px-4 py-3">{formatPrice(order.totalAmount)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge value={order.paymentStatus} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={order.status} />
                    </td>
                    <td className="px-4 py-3 text-gray-600">{formatDate(order.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.totalPages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-4">
              <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <span className="text-sm text-gray-600">
                Page {data.page} of {data.totalPages}
              </span>
              <Button variant="outline" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}