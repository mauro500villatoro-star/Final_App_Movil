import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models";

export async function login(req: Request, res: Response) {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(422).json({ message: "Correo y contraseña son obligatorios." });
  const user = await User.findOne({ where: { email: String(email).toLowerCase().trim() } });
  if (!user || !(await bcrypt.compare(String(password), user.password))) {
    return res.status(401).json({ message: "Credenciales incorrectas." });
  }
  const secret = process.env.JWT_SECRET;
  if (!secret) return res.status(500).json({ message: "JWT_SECRET no configurado." });
  const token = jwt.sign({ sub: String(user.id) }, secret, { expiresIn: (process.env.JWT_EXPIRES_IN || "8h") as jwt.SignOptions["expiresIn"] });
  return res.json({
    message: "Inicio de sesión correcto.",
    token,
    usuario: { id: user.id, nombre: user.nombre, email: user.email, carnet: user.carnet }
  });
}
