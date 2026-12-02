import type { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'inspecciones',
    canActivate: [authGuard],
    loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
  },
  { path: 'perfil', canActivate: [authGuard], loadComponent: () => import('./perfil/perfil.page').then((m) => m.PerfilPage) },
  { path: 'nueva-inspeccion', canActivate: [authGuard], loadComponent: () => import('./nueva-inspeccion/nueva-inspeccion.page').then((m) => m.NuevaInspeccionPage) },
  { path: 'inspecciones/:id', canActivate: [authGuard], loadComponent: () => import('./detalle-inspeccion/detalle-inspeccion.page').then((m) => m.DetalleInspeccionPage) },
  { path: 'home', redirectTo: 'inspecciones', pathMatch: 'full' },
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  { path: '**', redirectTo: '' },
];
