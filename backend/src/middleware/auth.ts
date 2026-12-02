import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { User } from "../models";

export interface AuthRequest extends Request { userId?: number; }
export async function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Token no proporcionado." });
  }
  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error("JWT_SECRET no configurado");
    const payload = jwt.verify(header.slice(7), secret) as jwt.JwtPayload;
    const userId = Number(payload.sub);
    if (!userId || !(await User.findByPk(userId))) {
      return res.status(401).json({ message: "Sesión inválida." });
    }
    req.userId = userId;
    next();
  } catch {
    return res.status(401).json({ message: "Token inválido o expirado." });
  }
}
