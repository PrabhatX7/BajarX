import Stripe from "stripe";

export const getStripe = () => new Stripe(process.env.STRIPE_SECRET_KEY as string);

export const currency = () => (process.env.STRIPE_CURRENCY ?? "npr").toLowerCase();