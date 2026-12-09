
import jwt from "jsonwebtoken";
import crypto from "crypto";
import type { Response } from "express";
import { AppDataSource } from "../config/data-source.js";
import { RefreshToken } from "../entities/RefreshToken.js";
import type { User, UserRole } from "../entities/User.js";

export interface TokenPayload {
  id: number;
  role: UserRole;
}

const ACCESS_MAX_AGE = 15 * 60 * 1000; // 15 minutes
const REFRESH_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: process.env.NODE_ENV === "production"
    ? ("none" as const)
    : ("lax" as const),
  secure: process.env.NODE_ENV === "production",
});

export const hashToken = (token: string) =>
  crypto.createHash("sha256").update(token).digest("hex");

export const signAccessToken = (payload: TokenPayload) =>
  jwt.sign(payload, process.env.JWT_SECRET as string, {
    expiresIn: "15m",
  });

export const issueTokens = async (res: Response, user: User) => {
  const accessToken = signAccessToken({
    id: user.id,
    role: user.role,
  });

  const refreshToken = crypto.randomBytes(48).toString("hex");

  await AppDataSource.getRepository(RefreshToken).save({
    user,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_MAX_AGE),
  });

  res.cookie("accessToken", accessToken, {
    ...cookieOptions(),
    maxAge: ACCESS_MAX_AGE,
  });

  res.cookie("refreshToken", refreshToken, {
    ...cookieOptions(),
    path: "/api/auth",
    maxAge: REFRESH_MAX_AGE,
  });
};

export const clearTokens = (res: Response) => {
  res.clearCookie("accessToken", cookieOptions());

  res.clearCookie("refreshToken", {
    ...cookieOptions(),
    path: "/api/auth",
  });
};

// Temporary cookie used between "password OK" and "code OK"
const TWO_FACTOR_COOKIE = "twoFactorToken";

const twoFactorSecret = () =>
  `${process.env.JWT_SECRET}:2fa`;

export const issueTwoFactorToken = (
  res: Response,
  otpId: number
) => {
  const token = jwt.sign(
    { otpId },
    twoFactorSecret(),
    { expiresIn: "5m" }
  );

  res.cookie(TWO_FACTOR_COOKIE, token, {
    ...cookieOptions(),
    path: "/api/auth",
    maxAge: 5 * 60 * 1000,
  });
};

export const verifyTwoFactorToken = (
  token: string
): number | null => {
  try {
    const decoded = jwt.verify(
      token,
      twoFactorSecret()
    ) as { otpId?: number };

    return typeof decoded.otpId === "number"
      ? decoded.otpId
      : null;
  } catch {
    return null;
  }
};

export const clearTwoFactorToken = (res: Response) => {
  res.clearCookie(TWO_FACTOR_COOKIE, {
    ...cookieOptions(),
    path: "/api/auth",
  });
};
