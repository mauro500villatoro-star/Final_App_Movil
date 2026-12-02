import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginResponse } from '../models/api.models';
import { SessionService } from './session.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  async login(email: string, password: string): Promise<LoginResponse> {
    const apiBaseUrl = environment.apiBaseUrl.replace(/\/+$/, '');
    const loginUrl = `${apiBaseUrl}/auth/login`;

    try {
      const response: unknown = await firstValueFrom(
        this.http.post<unknown>(
          loginUrl,
          { email, password },
          { headers: { 'Content-Type': 'application/json' } },
        ),
      );

      if (!response || typeof response !== 'object' || !('token' in response)) {
        throw new Error('El servidor respondió, pero no incluyó el campo token.');
      }

      const data = response as LoginResponse;
      if (typeof data.token !== 'string' || !data.token.trim()) {
        throw new Error('El servidor respondió con un token vacío o inválido.');
      }

      await this.session.setToken(data.token);
      if (data.usuario !== undefined) {
        await this.session.setUser(data.usuario);
      }
      return data;
    } catch (error: unknown) {
      if (error instanceof HttpErrorResponse) {
        throw this.describeHttpError(error, password);
      }
      throw error;
    }
  }

  async logout(): Promise<void> {
    await this.session.clear();
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  private describeHttpError(error: HttpErrorResponse, password: string): Error {
    if (error.status === 0) {
      return new Error(
        'No se pudo completar la petición (HTTP 0). Puede ser un problema de conexión o CORS; revisa la pestaña Network y Console del navegador.',
      );
    }

    if (error.status === 200) {
      return new Error(
        'El servidor respondió HTTP 200, pero el navegador no pudo interpretar la respuesta como JSON.',
      );
    }

    const serverMessage = this.getServerMessage(error.error);
    const safeMessage = serverMessage
      ? this.redactSecrets(serverMessage, password)
      : '';
    const detail = safeMessage ? `: ${safeMessage}` : '.';

    if (error.status === 400 || error.status === 401) {
      return new Error(`El servidor rechazó la autenticación (HTTP ${error.status})${detail}`);
    }

    if (error.status === 403) {
      return new Error(`El servidor denegó la petición (HTTP 403)${detail}`);
    }

    return new Error(`El servidor respondió con HTTP ${error.status}${detail}`);
  }

  private getServerMessage(body: unknown): string {
    if (!body || typeof body !== 'object') return '';
    const record = body as Record<string, unknown>;
    const message = record['message'] ?? record['error'];
    return typeof message === 'string' ? message.slice(0, 300) : '';
  }

  private redactSecrets(message: string, password: string): string {
    let safe = message;
    if (password) safe = safe.split(password).join('[dato oculto]');
    return safe.replace(/\bBearer\s+[^\s,;]+/gi, 'Bearer [token oculto]')
      .replace(/\b(token|access_token|refresh_token)\s*[:=]\s*[^\s,;]+/gi, '$1=[token oculto]');
  }
}
