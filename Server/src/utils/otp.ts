import crypto from "crypto";

export const OTP_TTL_MS = 5 * 50 * 1000;
export const MAX_OTP_ATTEMPTS = 5;

export const generateOtp = () => crypto.randomInt(100000, 1000000).toString();