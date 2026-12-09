import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Star, Trash2 } from "lucide-react";
import { api } from "../../api/client";
import Button from "../../components/Button";
import type { AdminReviewList } from "../../types";
import { formatDate } from "../../utils/format";

export default function AdminReviewsPage() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AdminReviewList | null>(null);
  const [error, setError] = useState("");

  const loadReviews = useCallback(
    () =>
      api<AdminReviewList>(`/admin/reviews?page=${page}`)
        .then((result) => {
          setData(result);
          setError("");
        })
        .catch((err) => setError(err instanceof Error ? err.message : "Could not load reviews")),
    [page]
  );

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this review?")) return;
    try {
      await api(`/admin/reviews/${id}`, { method: "DELETE" });
      if (data && data.reviews.length === 1 && page > 1) setPage(page - 1);
      else await loadReviews();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete the review");
    }
  };

  return (
    <div>
      <h2 className="text-xl font-semibold">Reviews</h2>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      {!data ? (
        !error && <p className="mt-6 text-gray-500">Loading reviews...</p>
      ) : data.reviews.length === 0 ? (
        <p className="mt-6 text-gray-500">No reviews yet.</p>
      ) : (
        <>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-gold/40">
            <table className="w-full text-left text-sm">
              <thead className="bg-amber-50 text-xs uppercase text-gray-600">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Rating</th>
                  <th className="px-4 py-3">Comment</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.reviews.map((review) => (
                  <tr key={review.id}>
                    <td className="px-4 py-3">
                      <Link to={`/products/${review.product.id}`} className="font-medium text-gold-dark hover:underline">
                        {review.product.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <p>{review.user?.name ?? "Deleted user"}</p>
                      <p className="text-xs text-gray-500">{review.user?.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1">
                        {review.rating}
                        <Star size={14} className="text-gold-dark" fill="currentColor" />
                      </span>
                    </td>
                    <td className="max-w-xs px-4 py-3 text-gray-700">{review.comment ?? "-"}</td>
                    <td className="px-4 py-3 text-gray-600">{formatDate(review.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleDelete(review.id)}
                        aria-label="Delete review"
                        className="rounded-md p-2 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={18} />
                      </button>
                    </td>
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