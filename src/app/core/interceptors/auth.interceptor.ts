import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { ToastController } from '@ionic/angular';
import { TimeoutError, catchError, from, switchMap, throwError, timeout } from 'rxjs';
import { SessionService } from '../services/session.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const session = inject(SessionService);
  const router = inject(Router);
  const toast = inject(ToastController);
  const isLogin = request.url.split('?')[0].endsWith('/auth/login');

  // Login is public: do not read Preferences or attach a stale/empty JWT.
  if (isLogin) return next(request);

  return from(session.token()).pipe(
    timeout({ first: 5_000 }),
    switchMap((token) => {
      const authenticatedRequest = token
        ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
        : request;
      const isInspectionCreate = request.method === 'POST'
        && request.url.split('?')[0].endsWith('/inspecciones');
      if (isInspectionCreate && typeof FormData !== 'undefined' && request.body instanceof FormData) {
        // Diagnostic metadata only; do not log the JWT, form values, or photo contents.
        console.info('[InspectaApp] POST /api/inspecciones interceptor', {
          bodyType: 'FormData',
          authorizationAttached: Boolean(token),
          contentTypeSetByApp: authenticatedRequest.headers.has('Content-Type'),
        });
      }
      return next(authenticatedRequest);
    }),
    catchError((error: unknown) => {
      if (error instanceof TimeoutError) {
        void toast.create({ message: 'Preferences tardó más de 5 segundos al leer la sesión; no se envió la petición.', duration: 5000, color: 'danger', position: 'top' }).then((value) => value.present());
        return throwError(() => new Error('No se pudo leer el token de Preferences en 5 segundos.'));
      }

      if (!(error instanceof HttpErrorResponse)) return throwError(() => error);
      if (error.status === 401) {
        void session.clear().then(() => router.navigateByUrl('/login', { replaceUrl: true }));
      } else if (error.status === 0 && !(request.method === 'POST' && request.url.split('?')[0].endsWith('/inspecciones'))) {
        void toast.create({ message: 'No se pudo conectar con el servicio. Revisa tu conexión.', duration: 3200, color: 'danger', position: 'top' }).then((value) => value.present());
      }
      return throwError(() => error);
    }),
  );
};
