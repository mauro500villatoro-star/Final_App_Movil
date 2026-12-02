import dotenv from "dotenv";
dotenv.config();
import bcrypt from "bcryptjs";
import { sequelize } from "./config/database";
import { User, InspectionType } from "./models";

async function seed() {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    const email = "inspector@inspecta.com";
    const password = "Inspecta2026*";
    const hash = await bcrypt.hash(password, 10);
    const [user] = await User.findOrCreate({
      where: { email },
      defaults: { nombre: "Inspector Demo", email, password: hash, carnet: "202404932", telefono: "", cargo: "Inspector de campo", zona: "Zona asignada" }
    });
    const types = ["Extintores", "Instalaciones eléctricas", "Bodegas", "Maquinaria"];
    for (const nombre of types) await InspectionType.findOrCreate({ where: { nombre }, defaults: { nombre, descripcion: `Inspección de ${nombre.toLowerCase()}` } });
    console.log("Datos iniciales listos.");
    console.log(`Usuario demo: ${user.email}`);
    console.log(`Contraseña demo: ${password}`);
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}
seed();
