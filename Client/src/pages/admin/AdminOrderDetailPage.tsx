import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ImageOff } from "lucide-react";
import { api, ApiError } from "../../api/client";
import Button from "../../components/Button";
import StatusBadge from "../../components/StatusBadge";
import type { AdminOrder, OrderStatus } from "../../types";
import { formatDate, formatPrice } from "../../utils/format";

const STATUSES: OrderStatus[] = ["pending", "processing", "shipped", "delivered", "cancelled"];

export default function AdminOrderDetailPage() {
    const { id = "" } = useParams();
    const [order, setOrder] = useState<AdminOrder | null>(null);
    const [newStatus, setNewStatus] = useState<OrderStatus | "">("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);

    const loadOrder = useCallback(
        () =>
            api<AdminOrder>(`/admin/orders/${id}`)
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

    const handleUpdate = async () => {
        if (!order) return;
        const target = newStatus || order.status;
        if (target === order.status) return;
        if (target === "cancelled" && !window.confirm("Cancel this order? The stock will be returned.")) return;

        setBusy(true);
        setError("");
        setMessage("");
        try {
            await api(`/admin/orders/${order.id}/status`, {
                method: "PUT",
                body: JSON.stringify({ status: target }),
            });
            setNewStatus("");
            setMessage("Status updated.");
            await loadOrder();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not update the status");
        } finally {
            setBusy(false);
        }
    };

    if (!order) {
        return error ? (
            <div>
                <p className="text-red-600">{error}</p>
                <Link to="/admin/orders" className="mt-2 inline-block text-gold-dark hover:underline">
                    Back to orders
                </Link>
            </div>
        ) : (
            <p className="text-gray-500">Loading order...</p>
        );
    }

    const locked = order.status === "cancelled";

    return (
        <div className="max-w-3xl">
            <Link to="/admin/orders" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gold-dark">
                <ArrowLeft size={16} />
                Back to orders
            </Link>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold">Order #{order.id}</h2>
                <div className="flex gap-2">
                    <StatusBadge value={order.status} />
                    <StatusBadge value={order.paymentStatus} />
                </div>
            </div>
            <p className="mt-1 text-sm text-gray-500">
                Placed on {formatDate(order.createdAt)}
                {order.paymentMethod ? ` · paid with ${order.paymentMethod}` : ""}
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-gold/40 p-4 text-sm">
                    <p className="font-semibold">Customer</p>
                    <p className="mt-1">{order.user?.name ?? "Deleted user"}</p>
                    <p className="text-gray-600">{order.user?.email}</p>
                </div>
                <div className="rounded-2xl border border-gold/40 p-4 text-sm">
                    <p className="font-semibold">Delivery</p>
                    <p className="mt-1 whitespace-pre-line text-gray-700">{order.shippingAddress}</p>
                    <p className="text-gray-700">Phone: {order.phone}</p>
                </div>
            </div>

            <ul className="mt-6 divide-y divide-gray-200 rounded-2xl border border-gold/40">
                {order.items.map((item) => (
                    <li key={item.id} className="flex items-center gap-4 p-4">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-100">
                            {item.product?.imageUrl ? (
                                <img src={item.product.imageUrl} alt={item.productName} className="h-full w-full object-cover" />
                            ) : (
                                <ImageOff size={20} className="text-gray-300" />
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

            <div className="mt-8 rounded-2xl border border-gold/40 p-4">
                <p className="font-semibold">Update status</p>
                {locked ? (
                    <p className="mt-2 text-sm text-gray-600">Cancelled orders cannot be changed.</p>
                ) : (
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                        <select
                            value={newStatus || order.status}
                            onChange={(e) => setNewStatus(e.target.value as OrderStatus)}
                            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm capitalize outline-none focus:border-gold"
                        >
                            {STATUSES.map((value) => (
                                <option key={value} value={value}>
                                    {value}
                                </option>
                            ))}
                        </select>
                        <Button onClick={handleUpdate} disabled={busy || !newStatus || newStatus === order.status}>
                            {busy ? "Saving..." : "Save status"}
                        </Button>
                    </div>
                )}
                {message && <p className="mt-3 text-sm text-green-700">{message}</p>}
                {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            </div>
        </div>
    );
}