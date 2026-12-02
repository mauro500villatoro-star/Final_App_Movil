# Verificación de requisitos de InspectaApp

| Requisito | Implementación |
|---|---|
| Componentes standalone, rutas y configuración HTTP | `src/main.ts`, `src/app/app.config.ts`, `src/app/app.routes.ts` |
| URL base y tipos de dominio | `src/environments/`, `src/app/core/models/api.models.ts` |
| Login con FormsModule y validación | `src/app/login/login.page.ts`, `login.page.html`, `login.page.scss` |
| Login JSON, extracción de token y sesión | `src/app/core/services/auth.service.ts`, `session.service.ts` |
| JWT en peticiones autenticadas; omite login | `src/app/core/interceptors/auth.interceptor.ts` |
| Guard funcional | `src/app/core/guards/auth.guard.ts` |
| Perfil: GET real y mapeo a campos editables | `src/app/perfil/perfil.page.ts`, `perfil.page.html`, `perfil.page.scss`, `src/app/core/services/perfil.service.ts` |
| Perfil: PUT observable, timeout, error y finalize | `perfil.service.ts`, `perfil.page.ts` |
| Listado, filtros, búsqueda y refresco | `src/app/home/home.page.ts`, `home.page.scss` |
| Catálogo remoto | `src/app/core/services/tipo-inspeccion.service.ts` |
| Formulario tipado, reglas condicionales y fechas | `src/app/nueva-inspeccion/nueva-inspeccion.page.ts`, `.scss` |
| Cámara, Blob y multipart | `nueva-inspeccion.page.ts`, `src/app/core/services/inspeccion.service.ts` |
| Detalle, galería y eliminación | `src/app/detalle-inspeccion/detalle-inspeccion.page.ts`, `.scss` |
| Identidad visual | SCSS local por página; tema global intacto en esta corrección |

## Estado de comprobación

- `npm run build`: correcto; permanecen advertencias de Browserslist para navegadores antiguos y de Sass `@import`.
- Chrome confirmó login HTTP 200, token/usuario, ausencia de Authorization en la petición pública y navegación a `/inspecciones`.
- Chrome confirmó `GET /perfil` HTTP 200 con claves `id`, `nombre`, `email`, `carnet`, `telefono`, `cargo`, `zona`, `createdAt`, `updatedAt`; el JWT se envió. Los valores no se imprimieron.
- GET llenó los campos nombre, cargo y zona; el teléfono real está vacío. La UI no imprime valores personales.
- No se envió PUT para no modificar el perfil real. Por tanto, no se afirma que el backend haya aceptado el payload ni se reporta un error PUT real. La página tiene timeout de 15 s y muestra el status/mensaje del servidor si falla.
- El preflight CORS permite `http://localhost:8100` pero no `https://localhost`; Android sigue bloqueado hasta que el origen nativo sea permitido. No se modificó AWS.
- La cámara no se probó en un dispositivo físico.
