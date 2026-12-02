import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastController } from '@ionic/angular';
import { IONIC_STANDALONE } from '../shared/components/ionic-standalone';
import { AuthService } from '../core/services/auth.service';

@Component({
  standalone: true,
  selector: 'app-login',
  imports: [...IONIC_STANDALONE, CommonModule, FormsModule],
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
})
export class LoginPage {
  correo = '';
  contrasena = '';
  busy = false;

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastController);

  async submit(): Promise<void> {
    if (!this.correo.trim() || !this.contrasena || this.busy) return;

    this.busy = true;
    try {
      await this.auth.login(this.correo.trim(), this.contrasena);
      await this.notify('Sesión iniciada.', 'success');
      // Close the in-page progress state before routing away from the login view.
      this.busy = false;
      await this.router.navigateByUrl('/inspecciones', { replaceUrl: true });
    } catch (error: unknown) {
      const message = error instanceof Error
        ? error.message
        : 'Ocurrió un error inesperado al iniciar sesión.';
      await this.notify(message, 'danger');
    } finally {
      this.busy = false;
    }
  }

  private async notify(message: string, color: 'success' | 'danger'): Promise<void> {
    const toast = await this.toast.create({
      message,
      duration: 4200,
      color,
      position: 'top',
    });
    await toast.present();
  }
}
