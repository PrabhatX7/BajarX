import { Router } from "express";
import bcrypt from "bcryptjs";
import { AppDataSource } from "../config/data-source.js";
import { User, UserRole } from "../entities/User.js";
import { RefreshToken } from "../entities/RefreshToken.js";
import { requireAuth } from "../middlewares/auth.js";
import { authLimiter } from "../middlewares/rateLimit.js";
import { issueTokens, clearTokens, hashToken, issueTwoFactorToken, verifyTwoFactorToken, clearTwoFactorToken } from "../utils/jwt.js";
import { sendOtpEmail } from "../utils/mailer.js";
import { generateOtp, OTP_TTL_MS, MAX_OTP_ATTEMPTS } from "../utils/otp.js";
import { verifyGoogleToken } from "../utils/google.js";
const router = Router();
// STEP 1 of login: check email + password, then email a code
router.post("/admin/login", authLimiter, async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        res.status(400).json({ message: "Email and password are required" });
        return;
    }
    const userRepo = AppDataSource.getRepository(User);
    const user = await userRepo.findOneBy({ email });
    if (!user || user.role !== UserRole.ADMIN || !user.password) {
        res.status(401).json({ message: "Invalid credentials" });
        return;
    }
    const passwordOk = await bcrypt.compare(password, user.password);
    if (!passwordOk) {
        res.status(401).json({ message: "Invalid credentials" });
        return;
    }
    // Password is correct: make a code, save its hash, email it
    const code = generateOtp();
    user.otpHash = hashToken(code);
    user.otpExpiresAt = new Date(Date.now() + OTP_TTL_MS);
    user.otpAttempts = 0;
    await userRepo.save(user);
    await sendOtpEmail(user.email, code);
    issueTwoFactorToken(res, user.id);
    res.json({
        twoFactorRequired: true,
        message: "A verification code was sent to your email",
    });
});
// STEP 2 of login: check the emailed code, then give the real tokens
router.post("/admin/verify-2fa", authLimiter, async (req, res) => {
    const { code } = req.body;
    const pending = req.cookies.twoFactorToken;
    if (!pending || !code) {
        res.status(400).json({ message: "Code is required" });
        return;
    }
    const userId = verifyTwoFactorToken(pending);
    if (!userId) {
        res.status(401).json({ message: "Verification expired, please log in again" });
        return;
    }
    const userRepo = AppDataSource.getRepository(User);
    const user = await userRepo.findOneBy({ id: userId });
    if (!user || user.role !== UserRole.ADMIN || !user.otpHash || !user.otpExpiresAt) {
        res.status(401).json({ message: "Invalid code" });
        return;
    }
    // Code too old, or too many wrong tries: cancel it
    if (user.otpExpiresAt < new Date() || user.otpAttempts >= MAX_OTP_ATTEMPTS) {
        user.otpHash = null;
        user.otpExpiresAt = null;
        user.otpAttempts = 0;
        await userRepo.save(user);
        res.status(401).json({ message: "Code expired, please log in again" });
        return;
    }
    // Wrong code: count the attempt
    if (hashToken(String(code)) !== user.otpHash) {
        user.otpAttempts += 1;
        await userRepo.save(user);
        res.status(401).json({ message: "Invalid code" });
        return;
    }
    // Correct code: wipe it so it can't be used twice
    user.otpHash = null;
    user.otpExpiresAt = null;
    user.otpAttempts = 0;
    await userRepo.save(user);
    clearTwoFactorToken(res);
    await issueTokens(res, user);
    res.json({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
    });
});
router.get("/me", requireAuth, (req, res) => {
    const { id, name, email, role, avatar } = req.user;
    res.json({ id, name, email, role, avatar });
});
router.post("/refresh", async (req, res) => {
    const incoming = req.cookies.refreshToken;
    if (!incoming) {
        res.status(401).json({ message: "No refresh token" });
        return;
    }
    const repo = AppDataSource.getRepository(RefreshToken);
    const stored = await repo.findOne({
        where: { tokenHash: hashToken(incoming) },
        relations: { user: true },
    });
    if (!stored || stored.expiresAt < new Date()) {
        if (stored)
            await repo.delete({ id: stored.id });
        clearTokens(res);
        res.status(401).json({ message: "Session expired, please log in again" });
        return;
    }
    await repo.delete({ id: stored.id }); // rotation: old token is now dead
    await issueTokens(res, stored.user);
    res.json({ message: "Token refreshed" });
});
router.post("/logout", async (req, res) => {
    const incoming = req.cookies.refreshToken;
    if (incoming) {
        await AppDataSource.getRepository(RefreshToken).delete({
            tokenHash: hashToken(incoming),
        });
    }
    clearTokens(res);
    res.json({ message: "Logged out successfully !" });
});
router.post("/google", authLimiter, async (req, res) => {
    const { credential } = req.body;
    if (!credential) {
        res.status(400).json({ message: "Google crediential is required" });
        return;
    }
    let profile;
    try {
        profile = await verifyGoogleToken(credential);
    }
    catch {
        profile = null;
    }
    if (!profile) {
        res.status(401).json({ message: "Invalid Google token" });
        return;
    }
    const userRepo = AppDataSource.getRepository(User);
    let user = await userRepo.findOneBy({ email: profile.email });
    if (user && user.role === UserRole.ADMIN) {
        res.status(403).json({ message: "Admin accounts must use the admin login" });
        return;
    }
    if (!user) {
        user = userRepo.create({
            email: profile.email,
            name: profile.name,
            avatar: profile.avatar,
            googleId: profile.googleId,
            role: UserRole.CUSTOMER,
        });
    }
    else {
        user.googleId = profile.googleId;
        user.avatar = profile.avatar;
    }
    await userRepo.save(user);
    await issueTokens(res, user);
    res.json({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
    });
});
export default router;
