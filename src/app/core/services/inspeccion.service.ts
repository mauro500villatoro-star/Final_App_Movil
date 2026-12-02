import { HttpClient, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom, map, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Inspeccion } from '../models/api.models';

export interface CrearInspeccionResult {
  inspeccion: Inspeccion;
  status: number;
}

const CREATE_TIMEOUT_MS = 30_000;
const DETAIL_TIMEOUT_MS = 15_000;

@Injectable({ providedIn: 'root' })
export class InspeccionService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBaseUrl.replace(/\/+$/, '')}/inspecciones`;

  getAll(): Promise<Inspeccion[]> {
    return firstValueFrom(this.http.get<Inspeccion[]>(this.url).pipe(timeout({ first: 15_000 })));
  }

  get(id: string): Promise<Inspeccion> {
    return firstValueFrom(this.http.get<unknown>(`${this.url}/${encodeURIComponent(id)}`).pipe(
      timeout({ first: DETAIL_TIMEOUT_MS }),
      map((body) => {
        if (!body || typeof body !== 'object' || !('id' in body)) {
          throw new Error('GET /api/inspecciones/:id respondió con una estructura distinta al objeto de inspección observado.');
        }
        return body as Inspeccion;
      }),
    ));
  }

  create(data: Record<string, unknown>, photos: Blob[]): Promise<CrearInspeccionResult> {
    const body = new FormData();
    const selectedTypeId = data['tipoInspeccionId'];
    if (typeof selectedTypeId !== 'number' || !Number.isSafeInteger(selectedTypeId)) {
      throw new Error('tipoInspeccionId debe ser el ID numérico entero del catálogo.');
    }
    for (const [key, value] of Object.entries(data)) {
      if (value !== null && value !== undefined) {
        body.append(key, key === 'tipoInspeccionId' ? String(selectedTypeId) : String(value));
      }
    }
    photos.forEach((photo, index) => {
      const extension = photo.type === 'image/png' ? 'png' : photo.type === 'image/webp' ? 'webp' : 'jpg';
      body.append('fotografias', photo, `evidencia-${index + 1}.${extension}`);
    });

    // Log only schema/metadata: never log form values, photos or the authorization token.
    console.info('[InspectaApp] POST /api/inspecciones', {
      bodyType: 'FormData',
      fieldNames: Array.from(body.keys()).filter((key) => key !== 'fotografias'),
      typeId: typeof data['tipoInspeccionId'] === 'number' ? data['tipoInspeccionId'] : null,
      photoCount: photos.length,
      photoMimeTypes: photos.map((photo) => photo.type || 'application/octet-stream'),
      contentTypeSetByApp: false,
    });

    return firstValueFrom(this.http.post<Inspeccion>(this.url, body, { observe: 'response' }).pipe(
      timeout({ first: CREATE_TIMEOUT_MS }),
    )).then((response: HttpResponse<Inspeccion>) => {
      if (!response.body) throw new Error(`POST /api/inspecciones respondió HTTP ${response.status} sin cuerpo.`);
      console.info('[InspectaApp] POST /api/inspecciones respondió', { status: response.status });
      return { inspeccion: response.body, status: response.status };
    });
  }

  delete(id: string): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${this.url}/${encodeURIComponent(id)}`));
  }
}
