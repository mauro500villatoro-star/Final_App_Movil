import { Response } from "express";
import { User } from "../models";
import { AuthRequest } from "../middleware/auth";

export async function getProfile(req: AuthRequest, res: Response) {
  const user = await User.findByPk(req.userId, { attributes: { exclude: ["password"] } });
  if (!user) return res.status(404).json({ message: "Perfil no encontrado." });
  return res.json(user);
}
export async function updateProfile(req: AuthRequest, res: Response) {
  const { nombre, telefono, cargo, zona } = req.body || {};
  if (!nombre || String(nombre).trim().length < 3) return res.status(422).json({ message: "El nombre completo es obligatorio." });
  const user = await User.findByPk(req.userId);
  if (!user) return res.status(404).json({ message: "Perfil no encontrado." });
  await user.update({ nombre: String(nombre).trim(), telefono: telefono || null, cargo: cargo || null, zona: zona || null });
  return res.json({ message: "Perfil actualizado.", perfil: { id: user.id, nombre: user.nombre, email: user.email, carnet: user.carnet, telefono: user.telefono, cargo: user.cargo, zona: user.zona } });
}
