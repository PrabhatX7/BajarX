export const formatPrice = (price: number | string) =>
  `Rs. ${Number(price).toLocaleString("en-IN")}`;

export const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
