import { Response } from "express";
import { InspectionType } from "../models";
export async function getTypes(_req: unknown, res: Response) {
  const types = await InspectionType.findAll({ order: [["id", "ASC"]] });
  return res.json(types);
}
