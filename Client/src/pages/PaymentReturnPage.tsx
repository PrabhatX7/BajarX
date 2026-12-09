import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { api } from "../api/client";
import Button from "../components/Button";

interface VerifyResult {
  status: "paid" | "pending" | "failed";
  orderId: number;
}

export default function PaymentReturnPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const sessionId = params.get("session_id");

  const [result, setResult] = useState<VerifyResult | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!sessionId) return;
    let ignore = false;

    api<VerifyResult>("/payments/stripe/verify", {
      method: "POST",
      body: JSON.stringify({ sessionId }),
    })
      .then((data) => {
        if (!ignore) setResult(data);
      })
      .catch((err) => {
        if (!ignore) setError(err instanceof Error ? err.message : "Could not verify the payment");
      });

    return () => {
      ignore = true;
    };
  }, [sessionId]);

  if (!sessionId) {
    return <p className="text-red-600">Missing payment information.</p>;
  }

  if (error) {
    return (
      <div className="py-10 text-center">
        <XCircle size={56} className="mx-auto text-red-600" />
        <p className="mt-4 text-red-600">{error}</p>
        <Button className="mt-6" onClick={() => navigate("/orders")}>
          My orders
        </Button>
      </div>
    );
  }

  if (!result) {
    return <p className="py-10 text-center text-gray-500">Confirming your payment...</p>;
  }

  const viewOrder = () => navigate(`/orders/${result.orderId}`, { replace: true });

  if (result.status === "paid") {
    return (
      <div className="py-10 text-center">
        <CheckCircle2 size={56} className="mx-auto text-green-600" />
        <h1 className="mt-4 text-2xl font-bold">Payment successful!</h1>
        <p className="mt-2 text-gray-700">
          Thank you. Your order <span className="font-semibold">#{result.orderId}</span> is confirmed.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button onClick={viewOrder}>View order</Button>
          <Button variant="outline" onClick={() => navigate("/products")}>
            Continue shopping
          </Button>
        </div>
      </div>
    );
  }

  if (result.status === "pending") {
    return (
      <div className="py-10 text-center">
        <Clock size={56} className="mx-auto text-amber-600" />
        <h1 className="mt-4 text-2xl font-bold">Payment is still processing</h1>
        <p className="mt-2 text-gray-700">Check your order again in a moment.</p>
        <Button className="mt-6" onClick={viewOrder}>
          View order
        </Button>
      </div>
    );
  }

  return (
    <div className="py-10 text-center">
      <XCircle size={56} className="mx-auto text-red-600" />
      <h1 className="mt-4 text-2xl font-bold">Payment was not completed</h1>
      <p className="mt-2 text-gray-700">Your order is saved. You can try paying again from the order page.</p>
      <Button className="mt-6" onClick={viewOrder}>
        View order
      </Button>
    </div>
  );
}