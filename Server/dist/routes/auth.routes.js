import { Router } from "express";
import bcrypt from "bcryptjs";
import { AppDataSource } from "../config/data-source.js";
import { User, UserRole } from "../entities/User.js";
import { OtpCode, OtpPurpose } from "../entities/OtpCode.js";
import { RefreshToken } from "../entities/RefreshToken.js";
import { requireAuth } from "../middlewares/auth.js";
import { authLimiter } from "../middlewares/rateLimit.js";
import { issueTokens, clearTokens, hashToken, issueTwoFactorToken, verifyTwoFactorToken, clearTwoFactorToken, } from "../utils/jwt.js";
import { sendOtpEmail } from "../utils/mailer.js";
import { generateOtp, OTP_TTL_MS, MAX_OTP_ATTEMPTS } from "../utils/otp.js";
import { verifyGoogleToken } from "../utils/google.js";
const router = Router();
const OTP_COOLDOWN_MS = 30 * 1000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// What the browser is allowed to know about a user (never the password)
const publicUser = (user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
});
// Save a fresh 6-digit code (hashed) in the database, email it, and set the temporary cookie.
// Returns false (after answering the browser) if the email could not be sent.
const startTwoFactor = async (res, data) => {
    const repo = AppDataSource.getRepository(OtpCode);
    // Cool-down: stops people from spamming someone's inbox (and using up the daily email quota)
    const recent = await repo.findOne({ where: { email: data.email }, order: { id: "DESC" } });
    if (recent && Date.now() - recent.createdAt.getTime() < OTP_COOLDOWN_MS) {
        res.status(429).json({ message: "Please wait 30 seconds before asking for another code" });
        return false;
    }
    // Only one live code per email: a new request replaces the old code
    await repo.delete({ email: data.email });
    const code = generateOtp();
    const otp = await repo.save(repo.create({
        email: data.email,
        purpose: data.purpose,
        codeHash: hashToken(code),
        attempts: 0,
        pendingName: data.pendingName ?? null,
        pendingPasswordHash: data.pendingPasswordHash ?? null,
        expiresAt: new Date(Date.now() + OTP_TTL_MS),
    }));
    try {
        await sendOtpEmail(data.email, code);
    }
    catch (err) {
        console.error("Could not send the verification email:", err);
        await repo.delete({ id: otp.id });
        res.status(500).json({ message: "Could not send the verification code. Please try again." });
        return false;
    }
    issueTwoFactorToken(res, otp.id);
    return true;
};
// SIGN UP, step 1: check the details, email a code. The account is only created after the code is correct.
router.post("/register", authLimiter, async (req, res) => {
    const name = String(req.body.name ?? "").trim();
    const email = String(req.body.email ?? "").trim().toLowerCase();
    const password = String(req.body.password ?? "");
    if (name.length < 2 || name.length > 100) {
        res.status(400).json({ message: "Please enter your name" });
        return;
    }
    if (!EMAIL_PATTERN.test(email) || email.length > 255) {
        res.status(400).json({ message: "Please enter a valid email address" });
        return;
    }
    if (password.length < 8 || Buffer.byteLength(password) > 72) {
        res.status(400).json({ message: "Password must be 8 to 72 characters" });
        return;
    }
    const existing = await AppDataSource.getRepository(User).findOneBy({ email });
    if (existing && existing.password) {
        res
            .status(409)
            .json({ message: "An account with this email already exists. Please log in instead." });
        return;
    }
    // (If the email belongs to a Google-only account, the code below adds a password to that SAME account)
    const passwordHash = await bcrypt.hash(password, 10);
    const sent = await startTwoFactor(res, {
        email,
        purpose: OtpPurpose.SIGNUP,
        pendingName: name,
        pendingPasswordHash: passwordHash,
    });
    if (!sent)
        return;
    res.json({ twoFactorRequired: true, message: "A verification code was sent to your email" });
});
// LOG IN, step 1: check email + password, email a code. Works for customers AND admins.
router.post("/login", authLimiter, async (req, res) => {
    const email = String(req.body.email ?? "").trim().toLowerCase();
    const password = String(req.body.password ?? "");
    if (!email || !password) {
        res.status(400).json({ message: "Email and password are required" });
        return;
    }
    const user = await AppDataSource.getRepository(User).findOneBy({ email });
    if (user && !user.password) {
        res.status(400).json({
            message: "This account uses Google sign-in. Continue with Google, or choose Sign up to add a password.",
        });
        return;
    }
    if (!user || !user.password || !(await bcrypt.compare(password, user.password))) {
        res.status(401).json({ message: "Invalid email or password" });
        return;
    }
    const sent = await startTwoFactor(res, { email: user.email, purpose: OtpPurpose.LOGIN });
    if (!sent)
        return;
    res.json({ twoFactorRequired: true, message: "A verification code was sent to your email" });
});
// STEP 2 (sign up and log in): check the emailed code, then give the real login cookies
router.post("/verify-2fa", authLimiter, async (req, res) => {
    const code = String(req.body.code ?? "").trim();
    const pending = req.cookies.twoFactorToken;
    if (!pending || !code) {
        res.status(400).json({ message: "Code is required" });
        return;
    }
    const otpId = verifyTwoFactorToken(pending);
    if (!otpId) {
        clearTwoFactorToken(res);
        res.status(401).json({ message: "Verification expired, please start again" });
        return;
    }
    const otpRepo = AppDataSource.getRepository(OtpCode);
    const userRepo = AppDataSource.getRepository(User);
    const otp = await otpRepo.findOneBy({ id: otpId });
    if (!otp) {
        clearTwoFactorToken(res);
        res.status(401).json({ message: "Code expired, please start again" });
        return;
    }
    // Too old: delete it
    if (otp.expiresAt < new Date()) {
        await otpRepo.delete({ id: otp.id });
        clearTwoFactorToken(res);
        res.status(401).json({ message: "Code expired, please start again" });
        return;
    }
    // Wrong code: count the attempt, and delete the code after too many tries
    if (hashToken(code) !== otp.codeHash) {
        otp.attempts += 1;
        if (otp.attempts >= MAX_OTP_ATTEMPTS) {
            await otpRepo.delete({ id: otp.id });
            clearTwoFactorToken(res);
            res.status(401).json({ message: "Too many wrong codes, please start again" });
            return;
        }
        await otpRepo.save(otp);
        res.status(401).json({ message: "Invalid code" });
        return;
    }
    // Correct code: find or create the account
    let user = await userRepo.findOneBy({ email: otp.email });
    if (otp.purpose === OtpPurpose.SIGNUP) {
        if (!otp.pendingPasswordHash || (user && user.password)) {
            await otpRepo.delete({ id: otp.id });
            clearTwoFactorToken(res);
            res.status(409).json({ message: "This email already has an account. Please log in." });
            return;
        }
        if (user) {
            // Google-only account: add the password to the same account
            user.password = otp.pendingPasswordHash;
        }
        else {
            user = userRepo.create({
                email: otp.email,
                name: otp.pendingName ?? otp.email,
                password: otp.pendingPasswordHash,
                role: UserRole.CUSTOMER,
            });
        }
        await userRepo.save(user);
    }
    if (!user) {
        await otpRepo.delete({ id: otp.id });
        clearTwoFactorToken(res);
        res.status(401).json({ message: "Invalid code" });
        return;
    }
    // Wipe the code so it can't be used twice
    await otpRepo.delete({ id: otp.id });
    clearTwoFactorToken(res);
    await issueTokens(res, user);
    res.json(publicUser(user));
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
// GOOGLE: no 2FA. If the email already has an account, we sign in to that SAME account.
router.post("/google", authLimiter, async (req, res) => {
    const { credential } = req.body;
    if (!credential) {
        res.status(400).json({ message: "Google credential is required" });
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
    const email = profile.email.toLowerCase();
    const userRepo = AppDataSource.getRepository(User);
    let user = await userRepo.findOneBy({ email });
    if (user && user.role === UserRole.ADMIN) {
        res.status(403).json({
            message: "Admin accounts must sign in with email, password and a verification code.",
        });
        return;
    }
    if (!user) {
        user = userRepo.create({
            email,
            name: profile.name,
            avatar: profile.avatar,
            googleId: profile.googleId,
            role: UserRole.CUSTOMER,
        });
    }
    else {
        // Same email as an account made with email + password: link Google to it
        user.googleId = profile.googleId;
        user.avatar = profile.avatar;
    }
    await userRepo.save(user);
    await issueTokens(res, user);
    res.json(publicUser(user));
});
export default router;
