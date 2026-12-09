import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import Button from "../components/Button";
import { useShop } from "../context/ShopContext";
import { formatPrice } from "../utils/format";

const inputClass =
  "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/30";

export default function CheckoutPage() {
  const { ready, cart, clearCart } = useShop();
  const navigate = useNavigate();
  const [shippingAddress, setShippingAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [placing, setPlacing] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setPlacing(true);
    try {
      const order = await api<{ id: number; totalAmount: number }>("/orders", {
        method: "POST",
        body: JSON.stringify({ shippingAddress, phone }),
      });

      try {
        const payment = await api<{ paymentUrl: string }>("/payments/stripe/initiate", {
          method: "POST",
          body: JSON.stringify({ orderId: order.id }),
        });
        window.location.href = payment.paymentUrl;
      } catch {
        // The order exists. If payment could not start, the customer can pay from the order page.
        clearCart();
        navigate(`/orders/${order.id}`, { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not place the order");
      setPlacing(false);
    }
  };

  if (!ready) return <p className="text-gray-500">Loading...</p>;

  if (cart.items.length === 0) {
    return (
      <div className="py-10 text-center">
        <p className="text-gray-600">Your cart is empty.</p>
        <Link to="/products" className="mt-2 inline-block text-gold-dark hover:underline">
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold">Checkout</h1>

      <div className="mt-6 grid gap-8 lg:grid-cols-3">
        <form onSubmit={handleSubmit} className="space-y-5 lg:col-span-2">
          <label className="block text-sm font-medium text-gray-700">
            Shipping address
            <textarea
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              rows={3}
              placeholder="Area, city, landmark"
              className={inputClass}
              required
            />
          </label>

          <label className="block text-sm font-medium text-gray-700">
            Phone number
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="98XXXXXXXX"
              className={inputClass}
              required
            />
          </label>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <Button type="submit" disabled={placing}>
            {placing ? "Placing order..." : "Place order"}
          </Button>
          <p className="text-xs text-gray-500">
            You will pay on Stripe's secure page. Test card: 4242 4242 4242 4242, any future date, any CVC.
          </p>
        </form>

        <aside className="h-fit rounded-2xl border border-gold/40 p-5">
          <h2 className="text-lg font-semibold">Your order</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {cart.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-3">
                <span className="truncate">
                  {item.product.name} × {item.quantity}
                </span>
                <span>{formatPrice(item.product.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex justify-between border-t pt-4 font-bold">
            <span>Total</span>
            <span>{formatPrice(cart.subtotal)}</span>
          </div>
        </aside>
      </div>
    </div>
  );
}