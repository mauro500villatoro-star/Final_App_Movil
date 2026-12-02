import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ToastController } from '@ionic/angular';
import { TimeoutError, catchError, from, map, of, timeout } from 'rxjs';
import { SessionService } from '../services/session.service';

export const authGuard: CanActivateFn = () => {
  const router = inject(Router);
  const session = inject(SessionService);
  const toast = inject(ToastController);

  return from(session.token()).pipe(
    timeout({ first: 5_000 }),
    map((token) => token ? true : router.createUrlTree(['/login'])),
    catchError((error: unknown) => {
      const message = error instanceof TimeoutError
        ? 'Preferences no respondió al comprobar la sesión en 5 segundos.'
        : error instanceof Error
          ? `No se pudo comprobar la sesión: ${error.message}`
          : 'No se pudo comprobar la sesión.';
      void toast.create({ message, duration: 4500, color: 'danger', position: 'top' }).then((value) => value.present());
      return of(router.createUrlTree(['/login']));
    }),
  );
};
