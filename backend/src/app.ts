import express from "express";
import cors from "cors";
import path from "path";
import routes from "./routes";

const app = express();

const configuredOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map(v => v.trim())
  .filter(Boolean);

const allowedOrigins = [
  "http://localhost:8100",
  "https://localhost",
  "capacitor://localhost",
  ...configuredOrigins
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    console.warn(`Origen CORS bloqueado: ${origin}`);
    return callback(new Error("Origen no permitido por CORS"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 204
}));

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.resolve(process.env.UPLOAD_DIR || "uploads")));

app.get("/api/health", (_req, res) =>
  res.json({ status: "ok", service: "backend-inspecta" })
);

app.use("/api", routes);

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);

  if (err?.code === "LIMIT_FILE_SIZE") {
    return res.status(422).json({ message: "Cada fotografía debe pesar máximo 5 MB." });
  }

  if (err?.code === "LIMIT_FILE_COUNT") {
    return res.status(422).json({ message: "Se permiten máximo 3 fotografías." });
  }

  return res.status(500).json({
    message: err?.message || "Error interno del servidor."
  });
});

export default app;
