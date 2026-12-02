import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AlertController, ToastController } from '@ionic/angular';
import { TimeoutError } from 'rxjs';
import { IONIC_STANDALONE } from '../shared/components/ionic-standalone';
import { InspeccionService } from '../core/services/inspeccion.service';
import { Inspeccion } from '../core/models/api.models';
import { RemoteImageDirective } from '../shared/components/remote-image.directive';

@Component({
  standalone: true,
  selector: 'app-detalle-inspeccion',
  imports: [...IONIC_STANDALONE, CommonModule, RemoteImageDirective],
  template: `
    <ion-header><ion-toolbar>
      <ion-buttons slot="start"><ion-back-button defaultHref="/inspecciones"></ion-back-button></ion-buttons>
      <ion-title>Detalle</ion-title>
      <ion-buttons slot="end" *ngIf="item()"><ion-button color="danger" (click)="confirmDelete()"><ion-icon name="trash-outline" slot="icon-only"></ion-icon></ion-button></ion-buttons>
    </ion-toolbar></ion-header>
    <ion-content class="ion-padding">
      <ng-container *ngIf="item() as inspection">
        <p class="code">{{inspection.codigo}}</p>
        <h1>{{inspection.sitio || inspection.nombreSitio || 'Inspección'}}</h1>
        <ion-chip [color]="inspection.estado === 'Conforme' ? 'success' : 'danger'">{{inspection.estado}}</ion-chip>
        <ion-list>
          <ion-item><ion-label>Tipo</ion-label><ion-note slot="end">{{typeName(inspection.tipo ?? inspection.tipoInspeccion)}}</ion-note></ion-item>
          <ion-item><ion-label>Fecha</ion-label><ion-note slot="end">{{inspection.fecha ? (inspection.fecha | date:'mediumDate') : '—'}}</ion-note></ion-item>
          <ion-item *ngIf="inspection.severidad"><ion-label>Severidad</ion-label><ion-note slot="end">{{inspection.severidad}}</ion-note></ion-item>
          <ion-item *ngIf="inspection.observaciones"><ion-label class="ion-text-wrap"><h2>Observaciones</h2><p>{{inspection.observaciones}}</p></ion-label></ion-item>
          <ion-item *ngIf="inspection.requiereSeguimiento !== undefined"><ion-label>Requiere seguimiento</ion-label><ion-note slot="end">{{inspection.requiereSeguimiento ? 'Sí' : 'No'}}</ion-note></ion-item>
          <ion-item *ngIf="inspection.fechaSeguimiento"><ion-label>Fecha seguimiento</ion-label><ion-note slot="end">{{inspection.fechaSeguimiento | date:'mediumDate'}}</ion-note></ion-item>
        </ion-list>
        <h2>Fotografías</h2>
        <ion-grid><ion-row><ion-col size="6" size-md="4" *ngFor="let photo of inspection.fotografias || []">
          <img class="photo" [appRemoteImage]="photo.url" (click)="preview(photo.url)" alt="Evidencia de inspección">
        </ion-col></ion-row></ion-grid>
      </ng-container>
      <div class="loading-state" *ngIf="loading()" role="status"><ion-spinner name="crescent" aria-hidden="true"></ion-spinner><span>Cargando detalle…</span></div>
      <div class="empty load-error" *ngIf="!loading() && !item()" role="alert"><h2>No se pudo cargar la inspección</h2><p>{{errorMessage()}}</p><ion-button (click)="backToList()">Regresar al listado</ion-button></div>
      <ion-modal [isOpen]="!!largePhoto()" (didDismiss)="largePhoto.set('')" class="viewer"><ng-template>
        <ion-content class="ion-padding"><ion-button fill="clear" (click)="largePhoto.set('')">Cerrar</ion-button><img [appRemoteImage]="largePhoto()" alt="Fotografía ampliada"></ion-content>
      </ng-template></ion-modal>
    </ion-content>
  `,
  styleUrl: './detalle-inspeccion.page.scss',
})
export class DetalleInspeccionPage {
  readonly item = signal<Inspeccion | null>(null);
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly largePhoto = signal('');

  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(InspeccionService);
  private readonly router = inject(Router);
  private readonly alert = inject(AlertController);
  private readonly toast = inject(ToastController);

  ionViewWillEnter(): void { void this.load(); }

  private async load(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('id');
    this.loading.set(true);
    this.item.set(null);
    this.errorMessage.set('');
    if (!id) {
      this.errorMessage.set('La ruta no contiene el identificador de la inspección.');
      this.loading.set(false);
      return;
    }
    try {
      this.item.set(await this.api.get(id));
    } catch (error: unknown) {
      this.errorMessage.set(this.describeError(id, error));
    } finally {
      this.loading.set(false);
    }
  }

  typeName(value: Inspeccion['tipo'] | Inspeccion['tipoInspeccion']): string {
    return typeof value === 'object' ? value?.nombre || 'Tipo de inspección' : value || 'Tipo de inspección';
  }

  preview(url: string): void { this.largePhoto.set(url); }
  backToList(): void { void this.router.navigateByUrl('/inspecciones'); }

  async confirmDelete(): Promise<void> {
    const dialog = await this.alert.create({
      header: 'Eliminar inspección',
      message: 'Esta acción no se puede deshacer. ¿Deseas continuar?',
      cssClass: 'delete-inspection-alert',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Eliminar', role: 'destructive', handler: () => void this.remove() },
      ],
    });
    await dialog.present();
  }

  private async remove(): Promise<void> {
    const current = this.item();
    if (!current) return;
    try {
      await this.api.delete(String(current.id));
      await this.notify('Inspección eliminada.', 'success');
      this.backToList();
    } catch (error: unknown) {
      await this.notify(error instanceof Error ? error.message : 'No se pudo eliminar la inspección.', 'danger');
    }
  }

  private describeError(id: string, error: unknown): string {
    const endpoint = `GET /api/inspecciones/${encodeURIComponent(id)}`;
    if (error instanceof TimeoutError) return `${endpoint} agotó el tiempo de espera (15 segundos).`;
    if (error instanceof HttpErrorResponse) {
      if (error.status === 404) return `La inspección con ID ${id} no existe (HTTP 404).`;
      if (error.status === 0) return `${endpoint} no recibió respuesta HTTP: ${error.message}. Revisa conexión y CORS.`;
      const body = error.error as Record<string, unknown> | string | null;
      const message = typeof body === 'string' ? body : body && typeof body === 'object' ? body['message'] ?? body['error'] : null;
      return `${endpoint} respondió HTTP ${error.status}${typeof message === 'string' ? `: ${this.redact(message)}` : '.'}`;
    }
    return error instanceof Error ? `${endpoint}: ${error.message}` : `${endpoint} falló con un error inesperado.`;
  }

  private redact(value: string): string {
    return value.replace(/\bBearer\s+[^\s,;]+/gi, 'Bearer [token oculto]')
      .replace(/\b(token|access_token|refresh_token)\s*[:=]\s*[^\s,;]+/gi, '$1=[token oculto]').slice(0, 300);
  }

  private async notify(message: string, color: 'success' | 'danger'): Promise<void> {
    const toast = await this.toast.create({ message, duration: 4000, color, position: 'top' });
    await toast.present();
  }
}
