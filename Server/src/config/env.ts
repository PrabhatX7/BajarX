// Stops the server at start-up if something important is missing,
// instead of failing later in a confusing way.
const REQUIRED = [
  "JWT_SECRET",
  "DB_HOST",
  "DB_PORT",
  "DB_USER",
  "DB_NAME",
  "CLIENT_URL",
  "BREVO_API_KEY",
  "MAIL_FROM_EMAIL",
  "STRIPE_SECRET_KEY",
  "GOOGLE_CLIENT_ID",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
];

export const checkEnv = () => {
  const missing = REQUIRED.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(", ")}`);
  }
  if ((process.env.JWT_SECRET ?? "").length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters long");
  }
  if (process.env.NODE_ENV !== "production") {
    console.warn("WARNING: NODE_ENV is not 'production'. Cookies will not be marked secure.");
  } else if (!(process.env.CLIENT_URL ?? "").startsWith("https://")) {
    console.warn("WARNING: CLIENT_URL should start with https:// in production.");
  }
};