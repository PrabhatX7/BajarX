import { useEffect, useState } from "react";
import { api } from "../../api/client";
import type { Customer } from "../../types";
import { formatDate, formatPrice } from "../../utils/format";

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<Customer[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Customer[]>("/admin/customers")
      .then(setCustomers)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load customers"));
  }, []);

  return (
    <div>
      <h2 className="text-xl font-semibold">Customers</h2>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      {!customers ? (
        !error && <p className="mt-6 text-gray-500">Loading customers...</p>
      ) : customers.length === 0 ? (
        <p className="mt-6 text-gray-500">No customers yet.</p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-2xl border border-gold/40">
          <table className="w-full text-left text-sm">
            <thead className="bg-amber-50 text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Total spent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {customers.map((customer) => (
                <tr key={customer.id}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {customer.avatar ? (
                        <img
                          src={customer.avatar}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-9 w-9 rounded-full object-cover"
                        />
                      ) : (
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-sm font-bold text-gold">
                          {customer.name[0]?.toUpperCase()}
                        </span>
                      )}
                      <div>
                        <p className="font-medium">{customer.name}</p>
                        <p className="text-xs text-gray-500">{customer.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{formatDate(customer.createdAt)}</td>
                  <td className="px-4 py-3">{customer.orderCount}</td>
                  <td className="px-4 py-3">{formatPrice(customer.totalSpent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}