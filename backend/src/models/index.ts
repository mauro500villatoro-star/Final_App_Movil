import {
  DataTypes, Model, Optional, Association, ForeignKey
} from "sequelize";
import { sequelize } from "../config/database";

export interface UserAttributes {
  id: number; nombre: string; email: string; password: string;
  carnet: string; telefono: string | null; cargo: string | null;
  zona: string | null; createdAt?: Date; updatedAt?: Date;
}
type UserCreation = Optional<UserAttributes, "id" | "telefono" | "cargo" | "zona">;
export class User extends Model<UserAttributes, UserCreation> implements UserAttributes {
  declare id: number; declare nombre: string; declare email: string;
  declare password: string; declare carnet: string;
  declare telefono: string | null; declare cargo: string | null; declare zona: string | null;
  declare readonly createdAt: Date; declare readonly updatedAt: Date;
}
User.init({
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  nombre: { type: DataTypes.STRING(120), allowNull: false },
  email: { type: DataTypes.STRING(150), allowNull: false, unique: true },
  password: { type: DataTypes.STRING, allowNull: false },
  carnet: { type: DataTypes.STRING(30), allowNull: false },
  telefono: { type: DataTypes.STRING(30), allowNull: true },
  cargo: { type: DataTypes.STRING(100), allowNull: true },
  zona: { type: DataTypes.STRING(120), allowNull: true }
}, { sequelize, tableName: "usuarios" });

export class InspectionType extends Model {
  declare id: number; declare nombre: string; declare descripcion: string | null;
}
InspectionType.init({
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  nombre: { type: DataTypes.STRING(100), allowNull: false, unique: true },
  descripcion: { type: DataTypes.STRING(255), allowNull: true }
}, { sequelize, tableName: "tipos_inspeccion", timestamps: false });

export class Inspection extends Model {
  declare id: number; declare usuarioId: ForeignKey<User["id"]>;
  declare tipoInspeccionId: ForeignKey<InspectionType["id"]>;
  declare codigo: string; declare sitio: string; declare fecha: Date;
  declare estado: "Conforme" | "No conforme"; declare severidad: string | null;
  declare observaciones: string | null; declare requiereSeguimiento: boolean;
  declare fechaSeguimiento: Date | null;
}
Inspection.init({
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  usuarioId: { type: DataTypes.INTEGER, allowNull: false, field: "usuario_id" },
  tipoInspeccionId: { type: DataTypes.INTEGER, allowNull: false, field: "tipo_inspeccion_id" },
  codigo: { type: DataTypes.STRING(30), allowNull: false, unique: true },
  sitio: { type: DataTypes.STRING(60), allowNull: false },
  fecha: { type: DataTypes.DATEONLY, allowNull: false },
  estado: { type: DataTypes.ENUM("Conforme", "No conforme"), allowNull: false },
  severidad: { type: DataTypes.ENUM("Baja", "Media", "Alta", "Crítica"), allowNull: true },
  observaciones: { type: DataTypes.TEXT, allowNull: true },
  requiereSeguimiento: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: "requiere_seguimiento" },
  fechaSeguimiento: { type: DataTypes.DATEONLY, allowNull: true, field: "fecha_seguimiento" }
}, { sequelize, tableName: "inspecciones" });

export class Photo extends Model {
  declare id: number; declare inspeccionId: ForeignKey<Inspection["id"]>;
  declare url: string; declare nombreArchivo: string;
}
Photo.init({
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  inspeccionId: { type: DataTypes.INTEGER, allowNull: false, field: "inspeccion_id" },
  url: { type: DataTypes.STRING(500), allowNull: false },
  nombreArchivo: { type: DataTypes.STRING(255), allowNull: false, field: "nombre_archivo" }
}, { sequelize, tableName: "fotografias", updatedAt: false });

User.hasMany(Inspection, { foreignKey: "usuarioId", as: "inspecciones", onDelete: "CASCADE" });
Inspection.belongsTo(User, { foreignKey: "usuarioId", as: "usuario" });
InspectionType.hasMany(Inspection, { foreignKey: "tipoInspeccionId", as: "inspecciones" });
Inspection.belongsTo(InspectionType, { foreignKey: "tipoInspeccionId", as: "tipo" });
Inspection.hasMany(Photo, { foreignKey: "inspeccionId", as: "fotografias", onDelete: "CASCADE" });
Photo.belongsTo(Inspection, { foreignKey: "inspeccionId", as: "inspeccion" });
