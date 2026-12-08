export const formatPrice = (price: number | string) =>
    `Rs. ${Number(price).toLocaleString("en-IN")}`;