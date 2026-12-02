import { Response } from "express";
import fs from "fs";
import path from "path";
import { Op } from "sequelize";
import { sequelize } from "../config/database";
import { Inspection, InspectionType, Photo } from "../models";
import { AuthRequest } from "../middleware/auth";

const removeUploaded = (files: Express.Multer.File[]) => files.forEach(f => {
  try { fs.unlinkSync(f.path); } catch { /* ignore */ }
});
const dateOnly = (v: unknown) => String(v || "").slice(0, 10);
const validDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

export async function createInspection(req: AuthRequest, res: Response) {
  const files = (req.files as Express.Multer.File[]) || [];
  const body = req.body || {};
  const { sitio, tipoInspeccionId, fecha, estado, severidad, observaciones, requiereSeguimiento, fechaSeguimiento } = body;
  const inspectionDate = dateOnly(fecha);
  const followDate = dateOnly(fechaSeguimiento);
  const today = new Date().toISOString().slice(0, 10);

  const fail = (status: number, message: string) => { removeUploaded(files); return res.status(status).json({ message }); };
  if (!sitio || String(sitio).trim().length < 5 || String(sitio).trim().length > 60) return fail(422, "El sitio debe tener entre 5 y 60 caracteres.");
  if (!tipoInspeccionId || !(await InspectionType.findByPk(Number(tipoInspeccionId)))) return fail(422, "Selecciona un tipo de inspección válido.");
  if (!validDate(inspectionDate) || inspectionDate > today) return fail(422, "La fecha de inspección no es válida o es futura.");
  if (!["Conforme", "No conforme"].includes(estado)) return fail(422, "Estado no válido.");
  if (estado === "No conforme") {
    if (!["Baja", "Media", "Alta", "Crítica"].includes(severidad)) return fail(422, "Selecciona una severidad válida.");
    if (!observaciones || String(observaciones).trim().length < 20) return fail(422, "Las observaciones requieren al menos 20 caracteres cuando el estado es No conforme.");
  }
  if (files.length < 1 || files.length > 3) return fail(422, "Adjunta entre 1 y 3 fotografías.");
  if (estado === "No conforme" && severidad === "Crítica" && files.length < 2) return fail(422, "Una inspección crítica requiere al menos 2 fotografías.");
  const follow = String(requiereSeguimiento) === "true";
  if (follow && (!validDate(followDate) || followDate <= inspectionDate)) return fail(422, "La fecha de seguimiento debe ser posterior a la inspección.");
  if (!follow && fechaSeguimiento) return fail(422, "No envíes fecha de seguimiento si no está activado.");

  const transaction = await sequelize.transaction();
  try {
    // Bloqueo transaccional para evitar códigos duplicados en registros simultáneos.
    await sequelize.query("SELECT pg_advisory_xact_lock(4932)", { transaction });

    // Obtener el número correlativo más alto, aunque se hayan eliminado inspecciones.
    const [sequenceRows] = await sequelize.query(
      `SELECT COALESCE(MAX(CAST(SPLIT_PART(codigo, '-', 3) AS INTEGER)), 0) AS max
       FROM inspecciones
       WHERE codigo LIKE 'INS-4932-%'`,
      { transaction }
    );

    const maxSequence = Number(
      (sequenceRows as Array<{ max: number | string }>)[0]?.max ?? 0
    );
    const code = `INS-4932-${String(maxSequence + 1).padStart(3, "0")}`;
    const inspection = await Inspection.create({
      usuarioId: req.userId!, tipoInspeccionId: Number(tipoInspeccionId), codigo: code,
      sitio: String(sitio).trim(), fecha: inspectionDate, estado,
      severidad: estado === "No conforme" ? severidad : null,
      observaciones: observaciones ? String(observaciones).trim() : null,
      requiereSeguimiento: follow, fechaSeguimiento: follow ? followDate : null
    }, { transaction });
    const base = (process.env.APP_URL || `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
    await Photo.bulkCreate(files.map(f => ({
      inspeccionId: inspection.id,
      nombreArchivo: path.basename(f.filename),
      url: `${base}/uploads/${encodeURIComponent(path.basename(f.filename))}`
    })), { transaction });
    await transaction.commit();
    const saved = await Inspection.findByPk(inspection.id, { include: [{ model: InspectionType, as: "tipo" }, { model: Photo, as: "fotografias" }] });
    return res.status(201).json({ message: "Inspección registrada correctamente.", codigo: code, inspeccion: saved });
  } catch (error) {
    await transaction.rollback();
    removeUploaded(files);
    throw error;
  }
}

export async function listInspections(req: AuthRequest, res: Response) {
  const where: any = { usuarioId: req.userId };
  const estado = String(req.query.estado || "");
  if (estado && estado !== "Todas") {
    if (!["Conforme", "No conforme"].includes(estado)) return res.status(422).json({ message: "Filtro de estado inválido." });
    where.estado = estado;
  }
  const search = String(req.query.buscar || "").trim();
  if (search) where[Op.or] = [{ sitio: { [Op.iLike]: `%${search}%` } }, { codigo: { [Op.iLike]: `%${search}%` } }];
  const rows = await Inspection.findAll({
    where, include: [{ model: InspectionType, as: "tipo", attributes: ["id", "nombre"] }, { model: Photo, as: "fotografias", attributes: ["id", "url"] }],
    order: [["fecha", "DESC"], ["id", "DESC"]]
  });
  return res.json(rows);
}

export async function getInspection(req: AuthRequest, res: Response) {
  const row = await Inspection.findOne({
    where: { id: Number(req.params.id), usuarioId: req.userId },
    include: [{ model: InspectionType, as: "tipo" }, { model: Photo, as: "fotografias" }]
  });
  if (!row) return res.status(404).json({ message: "Inspección no encontrada." });
  return res.json(row);
}

export async function deleteInspection(req: AuthRequest, res: Response) {
  const row = await Inspection.findOne({ where: { id: Number(req.params.id), usuarioId: req.userId }, include: [{ model: Photo, as: "fotografias" }] });
  if (!row) return res.status(404).json({ message: "Inspección no encontrada." });
  const photos = (row as any).fotografias as Photo[];
  await row.destroy();
  for (const photo of photos || []) {
    const filename = decodeURIComponent(photo.url.split("/").pop() || "");
    try { fs.unlinkSync(path.join(process.env.UPLOAD_DIR || "uploads", filename)); } catch { /* ignore */ }
  }
  return res.json({ message: "Inspección eliminada correctamente." });
}
