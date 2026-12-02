export interface Usuario { id?: string | number; nombre?: string; correo?: string; [key: string]: unknown; }
export interface PerfilUpdate { nombre: string; telefono: string; cargo: string; zona: string; }
export interface Perfil extends PerfilUpdate {
  id?: number | string;
  email?: string;
  carnet?: string;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}
export interface TipoInspeccion { id: number; nombre: string; [key: string]: unknown; }
export type EstadoInspeccion = 'Conforme' | 'No conforme';
export type Severidad = 'Baja' | 'Media' | 'Alta' | 'Crítica';
export interface Fotografia { url: string; nombre?: string; }
export interface Inspeccion { id: string | number; codigo: string; sitio?: string; nombreSitio?: string; tipo?: string | TipoInspeccion; tipoInspeccion?: string | TipoInspeccion; fecha?: string; estado: EstadoInspeccion; severidad?: Severidad | null; observaciones?: string | null; requiereSeguimiento?: boolean; fechaSeguimiento?: string | null; fotografias?: Fotografia[]; [key: string]: unknown; }
export interface LoginResponse { token: string; usuario?: Usuario; [key: string]: unknown; }
