import { Injectable, computed, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';

export interface LoginRequest {
  correo: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  correo: string;
  nombre: string;
  rol: 'ADMIN' | 'DOCENTE' | 'COORDINADOR';
  id: number;
  expiresIn: number;
}

const TOKEN_KEY   = 'unpa.tutorias.token';
const USER_KEY    = 'unpa.tutorias.user';
const EXPIRES_KEY = 'unpa.tutorias.expiresAt';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private readonly url = `${environment.apiUrl}/auth`;

  // Estado reactivo — cualquier componente puede leer currentUser().
  private _user = signal<LoginResponse | null>(this.readUserFromStorage());
  readonly currentUser = this._user.asReadonly();
  readonly isAuthenticated = computed(() => !!this._user() && !this.isExpired());

  constructor(private http: HttpClient, private router: Router) {}

  // ──────────────────────────────────────────
  //  Login / logout
  // ──────────────────────────────────────────
  login(req: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.url}/login`, req).pipe(
      tap(res => this.persistSession(res))
    );
  }

  logout(redirect: boolean = true): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(EXPIRES_KEY);
    this._user.set(null);
    if (redirect) this.router.navigate(['/login']);
  }

  // ──────────────────────────────────────────
  //  Getters que usa el interceptor / guard
  // ──────────────────────────────────────────
  getToken(): string | null {
    if (this.isExpired()) {
      // token vencido → limpia sin redirigir (el guard se encarga)
      this.logout(false);
      return null;
    }
    return localStorage.getItem(TOKEN_KEY);
  }

  isAdmin(): boolean {
    const u = this._user();
    return !!u && (u.rol === 'ADMIN' || u.rol === 'COORDINADOR');
  }

  // ──────────────────────────────────────────
  //  Internos
  // ──────────────────────────────────────────
  private persistSession(res: LoginResponse): void {
    const expiresAt = Date.now() + res.expiresIn * 1000;
    localStorage.setItem(TOKEN_KEY, res.token);
    localStorage.setItem(USER_KEY, JSON.stringify(res));
    localStorage.setItem(EXPIRES_KEY, String(expiresAt));
    this._user.set(res);
  }

  private readUserFromStorage(): LoginResponse | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) as LoginResponse : null;
    } catch {
      return null;
    }
  }

  private isExpired(): boolean {
    const raw = localStorage.getItem(EXPIRES_KEY);
    if (!raw) return true;
    const expiresAt = Number(raw);
    return !Number.isFinite(expiresAt) || Date.now() > expiresAt;
  }
}
