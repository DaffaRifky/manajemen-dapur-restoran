import type { Request, Response, NextFunction } from "express";
import { prisma, supabaseAdmin } from "../lib/client";

export type UserRole = "Owner" | "Waiter" | "Chef" | "Cashier";

declare global {
  namespace Express {
    interface Request {
      auth?: { userId: string; restaurantId: number; role: UserRole };
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ message: "Missing token" });

  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data.user) return res.status(401).json({ message: "Invalid token" });

  const user = await prisma.user.findUnique({ where: { id: data.user.id } });
  if (!user) return res.status(403).json({ message: "No restaurant for this user" });

  req.auth = { userId: user.id, restaurantId: user.restaurantId, role: user.role };
  next();
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.auth) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!allowedRoles.includes(req.auth.role)) {
      return res.status(403).json({ message: "Forbidden: insufficient role" });
    }

    return next();
  };
}
