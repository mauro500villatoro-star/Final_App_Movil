# InspectaApp

Frontend híbrido Ionic/Angular para registrar inspecciones de campo, adjuntar evidencia fotográfica y consultar registros guardados por el servicio REST desplegado.

## Tecnologías

- Ionic 9 con Angular 22 y TypeScript, páginas standalone y Angular Router.
- HttpClient y un interceptor funcional; guard funcional para las rutas protegidas.
- FormsModule para inicio de sesión y perfil; Typed Reactive Forms para inspecciones.
- Capacitor 9, `@capacitor/preferences` para la sesión y `@capacitor/camera` para la evidencia.
- Android ya está agregado en `android/`.

## Estructura

```text
src/app/core/guards/           Protección de rutas
src/app/core/interceptors/     JWT en peticiones HTTP
src/app/core/models/           Tipos de dominio
src/app/core/services/         Auth, perfil, inspecciones y catálogo
src/app/shared/components/     Importaciones Ionic standalone compartidas
src/app/login/                 Inicio de sesión
src/app/home/                  Listado, filtros y búsqueda
src/app/perfil/                Lectura y edición de perfil
src/app/nueva-inspeccion/      Formulario, validaciones y cámara
src/app/detalle-inspeccion/    Consulta, galería y eliminación
```

## Instalación y ejecución local

Requiere Node.js compatible con Angular 22, npm y Android Studio para Android.

```bash
npm install
npm start
```

Abre `http://localhost:8100` (`npm start` usa ese host/puerto para coincidir con el origen web permitido por CORS). La contraseña de prueba no se guarda en el cliente.

## Backend y contrato

La dirección está declarada en `src/environments/environment.ts` y `environment.prod.ts`:

```text
http://32.198.138.75:3002/api
```

Se consumen `POST /auth/login`, `GET|PUT /perfil`, `GET /tipos-inspeccion`, `POST|GET /inspecciones`, `GET /inspecciones/:id` y `DELETE /inspecciones/:id`. Las peticiones autenticadas llevan `Authorization: Bearer <JWT>`. Preferences conserva el token y, si login lo devuelve, los datos de usuario. Cerrar sesión elimina ambos valores.

### Contratos que falta confirmar con el backend

No se encontró documentación ni código de servidor en el proyecto. `GET /tipos-inspeccion` respondió `Token no proporcionado` sin sesión. El login sí se verificó en Chrome: respuesta HTTP 200 con las claves `message`, `token` y `usuario`. Perfil, catálogo autenticado, listado, detalle y creación aún requieren contrastar sus DTO reales.

- Login envia `POST /auth/login` con JSON `{ email, password }` y espera `{ token, usuario? }`;
- `GET /perfil` confirmado con campos `id`, `nombre`, `email`, `carnet`, `telefono`, `cargo`, `zona`, `createdAt`, `updatedAt`. El formulario mapea `nombre`, `telefono`, `cargo`, `zona`; el PUT envía solo esos cuatro campos editables. No se ejecutó PUT de prueba para no modificar los datos de la cuenta; la aceptación del payload debe verificarse en un entorno autorizado.
- Inspecciones se aceptan como arreglo o como `{ inspecciones: [...] }`; catálogo, como arreglo o `{ tiposInspeccion: [...] }`. Elementos de tipo usan `id` y `nombre`.
- Crear inspección prepara `sitio`, `tipoInspeccionId` (ID numérico del catálogo, serializado mediante `String(id)` en multipart), `fecha`, `estado`, `severidad`, `observaciones`, `requiereSeguimiento`, `fechaSeguimiento` y partes repetidas `fotografias`. El controlador backend confirmado extrae y valida `tipoInspeccionId`.
- Inspección de lectura usa `id`, `codigo`, `sitio` o `nombreSitio`, `tipoInspeccion`, `fecha`, `estado`, `severidad`, `observaciones`, `requiereSeguimiento`, `fechaSeguimiento` y `fotografias` con `url`.

Los DTO de GET /perfil quedan confirmados con la respuesta real. La lista de campos aceptados por PUT /perfil no se puede deducir con certeza del GET y queda pendiente de confirmación del contrato/documentación del backend. Los DTO de catálogo e inspecciones también requieren verificación autenticada.

## Autenticación y formularios

El interceptor añade el JWT desde una copia en memoria cargada una vez de Preferences. Las rutas de inspecciones, detalle, creación y perfil requieren token. El formulario de inspección consulta el catálogo en cada apertura, valida estado/severidad/observaciones de forma condicional, fechas y número de fotos.

## Cámara y multipart

La captura utiliza `Camera.getPhoto()` con calidad 75 y ancho máximo 1280, solicita permisos y convierte la URI retornada en Blob. La interfaz permite retirar una captura, exige una foto como mínimo (dos para severidad Crítica) y limita a tres. Cada Blob se añade a FormData usando la clave `fotografias`. No se asigna manualmente `Content-Type`: el WebView debe añadir el boundary multipart. En el listado/detalle, las imágenes deben tener URL persistente devuelta por el backend. La cámara debe validarse en un dispositivo Android; la compilación web no prueba el hardware.

## Android

`android/app/src/main/res/xml/network_security_config.xml` permite HTTP en claro únicamente al host IP de desarrollo de la API; el permiso de cámara y acceso a Internet se declaran en el manifiesto. La configuración HTTP no debe usarse para una API de producción: publicar el backend bajo HTTPS y retirar esa excepción.

```bash
npx cap sync android
npx cap open android
```

En Android Studio, selecciona un emulador/dispositivo y ejecuta **Run**. Para compilar desde CLI:

```bash
cd android
./gradlew assembleDebug
```

En Windows PowerShell usa `cd android; .\gradlew.bat assembleDebug`. El APK debug queda en `android/app/build/outputs/apk/debug/app-debug.apk`. Para distribución, configurar firma release en Android Studio/Gradle antes de generar `assembleRelease`.

## Compilación

```bash
npm run build
```


## Login: errores y CORS

El servicio quita barras finales de la URL base y construye una sola vez `POST /auth/login`. El cuerpo es JSON con las claves `email` y `password`; el encabezado `Content-Type` es `application/json`. Si la respuesta no contiene un `token` de texto no se crea una sesión. Los errores HTTP muestran el estado y, si existe, el mensaje del backend con valores de contraseña y tokens redactados. Para HTTP 0 se informa posible conexión/CORS y se recomienda revisar Network/Console.

Se envió un preflight OPTIONS sin credenciales al login. Para `Origin: http://localhost:8100`, el API respondió 204, permitió el método POST, el encabezado content-type y devolvió `Access-Control-Allow-Origin: http://localhost:8100`. Para `https://localhost` y `capacitor://localhost` no devolvió `Access-Control-Allow-Origin`; el navegador Android bloqueará las peticiones desde esos orígenes hasta que la política CORS del servidor los permita. No se cambió el backend. La prueba OPTIONS comprueba los encabezados CORS, pero no sustituye una prueba de login ejecutada dentro del navegador.


## Perfil: actualización y diagnóstico

`GET /perfil` respondió HTTP 200 con los campos `id`, `nombre`, `email`, `carnet`, `telefono`, `cargo`, `zona`, `createdAt` y `updatedAt`. La interfaz usa `nombre`, `telefono`, `cargo` y `zona`; PUT envía ese subconjunto y omite los campos identificadores/de servidor. El PUT no se probó contra la cuenta real para evitar alterar datos; si no responde en 15 segundos la vista cancela la espera, cierra el indicador y reporta `PUT /perfil no respondió en 15 segundos`.
