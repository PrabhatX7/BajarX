import jwt from "jsonwebtoken";
import { AppDataSource } from "../config/data-source.js";
import { User, UserRole } from "../entities/User.js";
export const requireAuth = async (req, res, next) => {
    try {
        const token = req.cookies.accessToken;
        if (!token) {
            res.status(401).json({ message: "Please log in first" });
            return;
        }
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await AppDataSource.getRepository(User).findOneBy({ id: decoded.id });
        if (!user) {
            res.status(401).json({ message: "User no longer exists" });
            return;
        }
        req.user = user;
        next();
    }
    catch {
        res.status(401).json({ message: "Invalid or expired token" });
    }
};
export const requireAdmin = (req, res, next) => {
    if (req.user?.role !== UserRole.ADMIN) {
        res.status(403).json({ message: "Admins only" });
        return;
    }
    next();
};
