import { HttpClient, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Perfil, PerfilUpdate } from '../models/api.models';

const PROFILE_TIMEOUT_MS = 15_000;

@Injectable({ providedIn: 'root' })
export class PerfilService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBaseUrl.replace(/\/+$/, '')}/perfil`;

  get(): Observable<Perfil> {
    return this.getWithResponse().pipe(
      map((response) => {
        if (!response.body) throw new Error('GET /perfil respondió sin contenido.');
        return response.body;
      }),
    );
  }

  getWithResponse(): Observable<HttpResponse<Perfil>> {
    return this.http.get<Perfil>(this.url, { observe: 'response' })
      .pipe(timeout({ first: PROFILE_TIMEOUT_MS }));
  }

  update(profile: PerfilUpdate): Observable<HttpResponse<Perfil>> {
    // GET /perfil returns nombre, telefono, cargo and zona as editable fields.
    // email, carnet, ids and timestamps are server-managed and are not sent back.
    const payload: PerfilUpdate = {
      nombre: profile.nombre,
      telefono: profile.telefono,
      cargo: profile.cargo,
      zona: profile.zona,
    };

    return this.http.put<Perfil>(this.url, payload, { observe: 'response' })
      .pipe(timeout({ first: PROFILE_TIMEOUT_MS }));
  }
}
