import dotenv from "dotenv";
dotenv.config();
import app from "./app";
import { sequelize } from "./config/database";

const port = Number(process.env.PORT || 3000);
async function start() {
  try {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      throw new Error("Configura JWT_SECRET con al menos 32 caracteres en .env");
    }
    await sequelize.authenticate();
    await sequelize.sync();
    console.log("PostgreSQL conectado y modelos sincronizados.");
    app.listen(port, "0.0.0.0", () => console.log(`InspectaApp API escuchando en http://localhost:${port}`));
  } catch (error) {
    console.error("No se pudo iniciar el backend:", error);
    process.exit(1);
  }
}
start();
