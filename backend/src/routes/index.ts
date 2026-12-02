import { Router } from "express";
import { login } from "../controllers/authController";
import { getProfile, updateProfile } from "../controllers/profileController";
import { getTypes } from "../controllers/typeController";
import { createInspection, listInspections, getInspection, deleteInspection } from "../controllers/inspectionController";
import { authenticate } from "../middleware/auth";
import { uploadPhotos } from "../middleware/upload";

const router = Router();
router.post("/auth/login", login);
router.get("/perfil", authenticate, getProfile);
router.put("/perfil", authenticate, updateProfile);
router.get("/tipos-inspeccion", authenticate, getTypes);
router.post("/inspecciones", authenticate, (req, res, next) => uploadPhotos(req, res, err => err ? next(err) : createInspection(req as any, res).catch(next)));
router.get("/inspecciones", authenticate, listInspections);
router.get("/inspecciones/:id", authenticate, getInspection);
router.delete("/inspecciones/:id", authenticate, deleteInspection);
export default router;
