import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { AppDataSource } from "../config/data-source.js";
import { User, UserRole } from "../entities/User.js";
import type { TokenPayload } from "../utils/jwt.js";

declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

export const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies.accessToken;
    if (!token) {
      res.status(401).json({ message: "Please log in first" });
      return;
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as TokenPayload;
    const user = await AppDataSource.getRepository(User).findOneBy({ id: decoded.id });
    if (!user) {
      res.status(401).json({ message: "User no longer exists" });
      return;
    }
    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};

export const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
  if (req.user?.role !== UserRole.ADMIN) {
    res.status(403).json({ message: "Admins only" });
    return;
  }
  next();
};