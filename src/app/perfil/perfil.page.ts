import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { TimeoutError, finalize, map, switchMap, take } from 'rxjs';
import { ToastController } from '@ionic/angular';
import { IONIC_STANDALONE } from '../shared/components/ionic-standalone';
import { Perfil, PerfilUpdate } from '../core/models/api.models';
import { PerfilService } from '../core/services/perfil.service';
import { AuthService } from '../core/services/auth.service';

@Component({
  standalone: true,
  selector: 'app-perfil',
  imports: [...IONIC_STANDALONE, CommonModule, FormsModule],
  templateUrl: './perfil.page.html',
  styleUrl: './perfil.page.scss',
})
export class PerfilPage {
  profile: Perfil | null = null;
  form: PerfilUpdate = { nombre: '', telefono: '', cargo: '', zona: '' };
  readonly busy = signal(false);
  operation: 'loading' | 'saving' | null = null;
  private verifyingUpdate = false;

  private readonly api = inject(PerfilService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastController);

  ionViewWillEnter(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.operation = 'loading';

    this.api.get().pipe(
      take(1),
      finalize(() => this.finishOperation()),
    ).subscribe({
      next: (profile) => {
        this.profile = profile;
        this.form = this.toEditableProfile(profile);
      },
      error: (error: unknown) => {
        void this.notify(this.describeError('GET', error), 'danger');
      },
    });
  }

  save(formRef: NgForm): void {
    formRef.control.markAllAsTouched();
    if (formRef.invalid || this.busy()) return;

    this.busy.set(true);
    this.operation = 'saving';
    const payload: PerfilUpdate = { ...this.form };

    this.api.update(payload).pipe(
      take(1),
      switchMap((response) => {
        this.verifyingUpdate = true;
        return this.api.getWithResponse().pipe(
          take(1),
          map((verification) => {
            if (!verification.body) throw new Error('GET /perfil respondió sin contenido.');
            return { persisted: verification.body, putStatus: response.status, getStatus: verification.status };
          }),
        );
      }),
      finalize(() => this.finishOperation()),
    ).subscribe({
      next: ({ persisted, putStatus, getStatus }) => {
        this.profile = persisted;
        this.form = this.toEditableProfile(persisted);
        const confirmed = Object.keys(payload).every((key) =>
          persisted[key as keyof PerfilUpdate] === payload[key as keyof PerfilUpdate],
        );
        void this.notify(confirmed
          ? `Perfil actualizado y confirmado al volver a consultar (PUT HTTP ${putStatus}, GET HTTP ${getStatus}).`
          : `El PUT respondió HTTP ${putStatus} y el GET HTTP ${getStatus}, pero devuelve valores distintos; revisa la respuesta del servidor.`,
        confirmed ? 'success' : 'danger');
      },
      error: (error: unknown) => {
        const description = this.describeError(this.verifyingUpdate ? 'GET de verificación' : 'PUT', error);
        void this.notify(this.verifyingUpdate
          ? `El PUT pudo guardar los cambios, pero no se pudo confirmar con GET /perfil: ${description}`
          : description, 'danger');
      },
    });
  }

  logout(): void {
    void this.auth.logout();
  }

  private toEditableProfile(profile: Perfil): PerfilUpdate {
    return {
      nombre: profile.nombre ?? '',
      telefono: profile.telefono ?? '',
      cargo: profile.cargo ?? '',
      zona: profile.zona ?? '',
    };
  }

  private finishOperation(): void {
    this.busy.set(false);
    this.operation = null;
    this.verifyingUpdate = false;
  }

  private describeError(method: 'GET' | 'PUT' | 'GET de verificación', error: unknown): string {
    if (error instanceof TimeoutError) {
      return `${method} /perfil no respondió en 15 segundos. El indicador se cerró; revisa la solicitud en Network.`;
    }

    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return `${method} /perfil falló sin respuesta HTTP (estado 0); revisa conexión y CORS en Network/Console.`;
      }
      const body = error.error as Record<string, unknown> | string | null;
      const serverMessage = typeof body === 'string'
        ? body
        : body && typeof body === 'object'
          ? body['message'] ?? body['error']
          : null;
      const detail = typeof serverMessage === 'string'
        ? `: ${serverMessage
          .replace(/\bBearer\s+[^\s,;]+/gi, 'Bearer [token oculto]')
          .replace(/\b(token|access_token|refresh_token)\s*[:=]\s*[^\s,;]+/gi, '$1=[token oculto]')
          .slice(0, 300)}`
        : '';
      return `${method} /perfil respondió HTTP ${error.status}${detail}.`;
    }

    return error instanceof Error
      ? `${method} /perfil: ${error.message}`
      : `${method} /perfil falló con un error inesperado.`;
  }

  private async notify(message: string, color: 'success' | 'danger'): Promise<void> {
    const toast = await this.toast.create({ message, duration: 5000, color, position: 'top' });
    await toast.present();
  }
}
