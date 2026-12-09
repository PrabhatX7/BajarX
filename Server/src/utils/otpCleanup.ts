import { LessThan } from "typeorm";
import { AppDataSource } from "../config/data-source.js";
import { OtpCode } from "../entities/OtpCode.js";

const SWEEP_EVERY_MS = 30 * 1000; // look for old codes every 30 seconds

const deleteExpiredCodes = async () => {
  try {
    await AppDataSource.getRepository(OtpCode).delete({
      expiresAt: LessThan(new Date()),
    });
  } catch (err) {
    console.error("OTP cleanup failed:", err);
  }
};

export const startOtpCleanup = () => {
  void deleteExpiredCodes(); // clear anything left over from before a restart
  setInterval(deleteExpiredCodes, SWEEP_EVERY_MS).unref();
};