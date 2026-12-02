import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { TimeoutError } from 'rxjs';
import { Router } from '@angular/router';
import { ToastController } from '@ionic/angular';
import { IONIC_STANDALONE } from '../shared/components/ionic-standalone';
import { Inspeccion } from '../core/models/api.models';
import { InspeccionService } from '../core/services/inspeccion.service';
import { AuthService } from '../core/services/auth.service';
import { PerfilService } from '../core/services/perfil.service';
import { RemoteImageDirective } from '../shared/components/remote-image.directive';

type InspectionFilter = 'Todas' | 'Conforme' | 'No conforme';

@Component({
  standalone: true,
  selector: 'app-home',
  imports: [...IONIC_STANDALONE, CommonModule, RemoteImageDirective],
  template: `
    <ion-header><ion-toolbar>
      <ion-title>Inspecta<span>App</span></ion-title>
      <ion-buttons slot="end">
        <ion-button (click)="profile()" aria-label="Perfil"><ion-icon name="person-circle-outline" slot="icon-only"></ion-icon></ion-button>
        <ion-button (click)="logout()" aria-label="Cerrar sesión"><ion-icon name="log-out-outline" slot="icon-only"></ion-icon></ion-button>
      </ion-buttons>
    </ion-toolbar></ion-header>
    <ion-content>
      <div class="welcome"><div><small>BUEN DÍA, INSPECTOR</small><h1>{{name()}}</h1></div><ion-chip>• 4932</ion-chip></div>
      <ion-searchbar placeholder="Buscar sitio o código" (ionInput)="setQuery($any($event).detail.value || '')"></ion-searchbar>
      <ion-segment [value]="filter()" (ionChange)="setFilter($any($event).detail.value)">
        <ion-segment-button value="Todas">Todas</ion-segment-button>
        <ion-segment-button value="Conforme">Conformes</ion-segment-button>
        <ion-segment-button value="No conforme">No conformes</ion-segment-button>
      </ion-segment>
      <ion-refresher slot="fixed" (ionRefresh)="refresh($event)"><ion-refresher-content></ion-refresher-content></ion-refresher>
      <ion-list lines="none">
        <ion-card button *ngFor="let x of filtered()" (click)="detail(x)">
          <ion-card-content><div class="row">
            <img *ngIf="x.fotografias?.[0]?.url" class="thumb" [appRemoteImage]="x.fotografias?.[0]?.url" alt="Evidencia">
            <div><small>{{x.codigo}}</small><h2>{{x.sitio || x.nombreSitio || 'Inspección'}}</h2><p>{{typeName(x.tipo || x.tipoInspeccion)}} · {{x.fecha | date:'mediumDate'}}</p></div>
            <ion-chip [color]="x.estado === 'Conforme' ? 'success' : 'danger'">{{x.estado}}</ion-chip>
          </div><p *ngIf="x.severidad">Severidad: {{x.severidad}}</p></ion-card-content>
        </ion-card>
      </ion-list>
      <div class="loading-state" *ngIf="loading()" role="status"><ion-spinner name="crescent" aria-hidden="true"></ion-spinner><span>Cargando inspecciones…</span></div>
      <div class="load-error" *ngIf="!loading() && errorMessage()" role="alert"><h2>No se pudo cargar el listado</h2><p>{{errorMessage()}}</p><ion-button (click)="load()">Reintentar</ion-button></div>
      <div class="empty" *ngIf="!loading() && !errorMessage() && !filtered().length"><h2>Aún no hay inspecciones</h2><p>Registra una inspección para comenzar.</p></div>
      <ion-fab slot="fixed" vertical="bottom" horizontal="end"><ion-fab-button (click)="create()"><ion-icon name="add"></ion-icon></ion-fab-button></ion-fab>
    </ion-content>
  `,
  styleUrl: './home.page.scss',
})
export class HomePage {
  readonly items = signal<Inspeccion[]>([]);
  readonly loading = signal(false);
  readonly filter = signal<InspectionFilter>('Todas');
  readonly query = signal('');
  readonly name = signal('Inspector');
  readonly errorMessage = signal('');
  readonly filtered = computed(() => {
    const currentFilter = this.filter();
    const search = this.query().trim().toLocaleLowerCase();
    return this.items().filter((item) => {
      const matchesFilter = currentFilter === 'Todas' || item.estado === currentFilter;
      const searchable = `${item.sitio || item.nombreSitio || ''} ${item.codigo || ''}`.toLocaleLowerCase();
      return matchesFilter && searchable.includes(search);
    });
  });

  private readonly api = inject(InspeccionService);
  private readonly auth = inject(AuthService);
  private readonly perfil = inject(PerfilService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastController);

  ionViewWillEnter(): void {
    void this.load();
    this.perfil.get().subscribe({ next: (profile) => this.name.set(profile.nombre || 'Inspector'), error: () => undefined });
  }

  setFilter(value: string | null | undefined): void {
    this.filter.set(value === 'Conforme' || value === 'No conforme' ? value : 'Todas');
  }

  setQuery(value: string): void { this.query.set(value); }

  async load(): Promise<void> {
    if (this.loading()) return;
    this.loading.set(true);
    this.errorMessage.set('');
    try {
      const response = await this.api.getAll();
      const rows = Array.isArray(response)
        ? response
        : (response as unknown as { inspecciones?: Inspeccion[] }).inspecciones;
      if (!Array.isArray(rows)) throw new Error('GET /api/inspecciones devolvió una estructura inesperada.');
      this.items.set(rows);
    } catch (error: unknown) {
      const message = this.describeListError(error);
      this.errorMessage.set(message);
      await this.notify(message, 'danger');
    } finally {
      this.loading.set(false);
    }
  }

  async refresh(event: CustomEvent): Promise<void> {
    try { await this.load(); }
    finally { (event.target as HTMLIonRefresherElement).complete(); }
  }

  detail(item: Inspeccion): void { void this.router.navigate(['/inspecciones', item.id]); }
  create(): void { void this.router.navigateByUrl('/nueva-inspeccion'); }
  profile(): void { void this.router.navigateByUrl('/perfil'); }
  logout(): void { void this.auth.logout(); }

  typeName(value: Inspeccion['tipo'] | Inspeccion['tipoInspeccion']): string {
    return typeof value === 'object' ? value?.nombre || 'Tipo de inspección' : value || 'Tipo de inspección';
  }

  private describeListError(error: unknown): string {
    if (error instanceof TimeoutError) return 'GET /api/inspecciones agotó el tiempo de espera (15 segundos).';
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) return `GET /api/inspecciones no recibió respuesta HTTP: ${error.message}. Revisa conexión y CORS.`;
      const body = error.error as Record<string, unknown> | string | null;
      const message = typeof body === 'string' ? body : body && typeof body === 'object' ? body['message'] ?? body['error'] : null;
      return `GET /api/inspecciones respondió HTTP ${error.status}${typeof message === 'string' ? `: ${this.redact(message)}` : '.'}`;
    }
    return error instanceof Error ? `GET /api/inspecciones: ${error.message}` : 'GET /api/inspecciones falló con un error inesperado.';
  }

  private redact(value: string): string {
    return value.replace(/\bBearer\s+[^\s,;]+/gi, 'Bearer [token oculto]')
      .replace(/\b(token|access_token|refresh_token)\s*[:=]\s*[^\s,;]+/gi, '$1=[token oculto]').slice(0, 300);
  }

  private async notify(message: string, color: string): Promise<void> {
    const toast = await this.toast.create({ message, duration: 4000, color, position: 'top' });
    await toast.present();
  }
}
