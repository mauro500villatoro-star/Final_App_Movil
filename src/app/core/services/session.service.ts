import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

@Injectable({ providedIn: 'root' })
export class SessionService {
  private tokenValue: string | null = null;
  private ready: Promise<void>;
  constructor() { this.ready = Preferences.get({ key: 'inspecta.token' }).then(({ value }) => { this.tokenValue = value; }); }
  async token(): Promise<string | null> { await this.ready; return this.tokenValue; }
  async setToken(value: string): Promise<void> { this.tokenValue = value; await Preferences.set({ key: 'inspecta.token', value }); }
  async setUser(value: unknown): Promise<void> { await Preferences.set({ key: 'inspecta.user', value: JSON.stringify(value) }); }
  async user<T>(): Promise<T | null> { const { value } = await Preferences.get({ key: 'inspecta.user' }); if (!value) return null; try { return JSON.parse(value) as T; } catch { return null; } }
  async clear(): Promise<void> { this.tokenValue = null; await Promise.all([Preferences.remove({ key: 'inspecta.token' }), Preferences.remove({ key: 'inspecta.user' })]); }
}
