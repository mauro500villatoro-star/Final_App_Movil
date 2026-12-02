# Backend InspectaApp

Backend REST con Express, TypeScript, Sequelize y PostgreSQL.

## Requisitos
- Node.js 20 o superior
- PostgreSQL 14 o superior
- npm

## Instalación
```bash
npm install
```

Copia `.env.example` a `.env` y configura los datos reales de PostgreSQL. Cambia `JWT_SECRET` por una cadena aleatoria de al menos 32 caracteres.

Crea la base de datos:
```sql
CREATE DATABASE inspecta_db;
```

Ejecuta los datos iniciales:
```bash
npm run seed
```

Credenciales de demostración creadas por el seed:
- Correo: `inspector@inspecta.com`
- Contraseña: `Inspecta2026*`

Cambia estas credenciales antes de usar el sistema fuera de una demostración.

## Ejecutar
Desarrollo:
```bash
npm run dev
```
Compilar:
```bash
npm run build
```
Producción:
```bash
npm start
```

Comprobación: `GET http://localhost:3000/api/health`

## Endpoints
Todas las rutas salvo login y health requieren `Authorization: Bearer TOKEN`.

- `POST /api/auth/login` `{ "email": "...", "password": "..." }`
- `GET /api/perfil`
- `PUT /api/perfil` `{ "nombre": "...", "telefono": "...", "cargo": "...", "zona": "..." }`
- `GET /api/tipos-inspeccion`
- `POST /api/inspecciones` multipart/form-data: `sitio`, `tipoInspeccionId`, `fecha` (YYYY-MM-DD), `estado`, opcionales `severidad`, `observaciones`, `requiereSeguimiento` (`true`/`false`), `fechaSeguimiento`, y archivos `fotografias` (1 a 3).
- `GET /api/inspecciones?estado=Conforme`
- `GET /api/inspecciones?buscar=extintor`
- `GET /api/inspecciones/:id`
- `DELETE /api/inspecciones/:id`

## Fotografías
Las imágenes se reciben como multipart/form-data en el campo `fotografias`, se guardan en `uploads/` y se exponen mediante `/uploads/...`. Se aceptan JPG, PNG y WEBP de hasta 5 MB cada una. Esta estrategia guarda los archivos en el sistema de archivos local; para despliegues con almacenamiento efímero se debe usar almacenamiento persistente externo.

## Código de inspección
Se genera en el servidor con el formato `INS-4932-NNN`, usando el carné proporcionado. Para otro carné, modifica el prefijo en `src/controllers/inspectionController.ts`.

## Nota
`sequelize.sync()` crea las tablas automáticamente en este proyecto de evaluación. Para producción se recomienda usar migraciones.
