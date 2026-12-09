import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import type { FormEvent } from "react";
import { Star } from "lucide-react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type { MyReviewStatus, ReviewList } from "../types";
import { formatDate } from "../utils/format";
import Button from "./Button";

function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex text-gold-dark">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} fill={n <= Math.round(value) ? "currentColor" : "none"} />
      ))}
    </span>
  );
}

export default function ReviewsSection({ productId }: { productId: number }) {
  const { user } = useAuth();
  const { hash } = useLocation();
  const [data, setData] = useState<ReviewList | null>(null);
  const [status, setStatus] = useState<MyReviewStatus | null>(null);
  const [reload, setReload] = useState(0);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let ignore = false;
    api<ReviewList>(`/reviews/product/${productId}`)
      .then((result) => {
        if (!ignore) setData(result);
      })
      .catch(() => undefined);
    return () => {
      ignore = true;
    };
  }, [productId, reload]);

  useEffect(() => {
    if (!user) return;
    let ignore = false;
    api<MyReviewStatus>(`/reviews/product/${productId}/mine`)
      .then((result) => {
        if (ignore) return;
        setStatus(result);
        setRating(result.myReview?.rating ?? 0);
        setComment(result.myReview?.comment ?? "");
      })
      .catch(() => undefined);
    return () => {
      ignore = true;
    };
  }, [productId, user, reload]);

  // Arriving from "My orders" with #reviews: scroll to this section once it has loaded
  useEffect(() => {
    if (hash === "#reviews" && data) {
      document.getElementById("reviews")?.scrollIntoView({ behavior: "smooth" });
    }
  }, [hash, data === null]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (rating < 1) {
      setError("Please choose a rating from 1 to 5 stars");
      return;
    }
    setError("");
    setMessage("");
    setSaving(true);
    try {
      await api("/reviews", {
        method: "POST",
        body: JSON.stringify({ productId, rating, comment }),
      });
      setMessage("Thank you! Your review was saved.");
      setReload((n) => n + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your review");
    } finally {
      setSaving(false);
    }
  };

  const canReview = Boolean(user && status?.canReview);

  return (
    <section id="reviews">
      <h2 className="text-2xl font-bold">Reviews</h2>

      {data && (
        <div className="mt-2 flex items-center gap-2 text-sm text-gray-600">
          <Stars value={data.average} size={18} />
          <span>
            {data.count > 0 ? `${data.average} out of 5 (${data.count} reviews)` : "No reviews yet"}
          </span>
        </div>
      )}

      {canReview && (
        <form onSubmit={handleSubmit} className="mt-6 rounded-2xl border border-gold/40 p-4">
          <p className="font-semibold">{status?.myReview ? "Update your review" : "Write a review"}</p>
          <div className="mt-2 flex gap-1" role="radiogroup" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
                onClick={() => setRating(n)}
                className="text-gold-dark"
              >
                <Star size={26} fill={n <= rating ? "currentColor" : "none"} />
              </button>
            ))}
          </div>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="Tell others what you think (optional)"
            className="mt-3 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/30"
          />
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
          {message && <p className="mt-2 text-sm text-green-700">{message}</p>}
          <Button type="submit" disabled={saving} className="mt-3">
            {saving ? "Saving..." : status?.myReview ? "Update review" : "Submit review"}
          </Button>
        </form>
      )}

      {user && status && !status.canReview && (
        <p className="mt-4 text-sm text-gray-500">Only customers who bought this product can review it.</p>
      )}

      <ul className="mt-6 space-y-4">
        {data?.reviews.map((review) => (
          <li key={review.id} className="rounded-2xl border border-gray-200 p-4">
            <div className="flex items-center gap-3">
              {review.user.avatar ? (
                <img
                  src={review.user.avatar}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-sm font-bold text-gold">
                  {review.user.name[0]?.toUpperCase()}
                </span>
              )}
              <div>
                <p className="text-sm font-semibold">{review.user.name}</p>
                <div className="flex items-center gap-2">
                  <Stars value={review.rating} size={14} />
                  <span className="text-xs text-gray-500">{formatDate(review.createdAt)}</span>
                </div>
              </div>
            </div>
            {review.comment && <p className="mt-2 whitespace-pre-line text-sm text-gray-700">{review.comment}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}