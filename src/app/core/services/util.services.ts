import { Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { BehaviorSubject, Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
// ============================================================
// NotificacionService  –  toasts globales
// ============================================================
@Injectable({ providedIn: 'root' })
export class NotificacionService {

  constructor(private snackBar: MatSnackBar) {}

  exito(mensaje: string, duracion = 3000): void {
    this.snackBar.open(mensaje, 'Cerrar', {
      duration: duracion,
      horizontalPosition: 'end',
      verticalPosition: 'top',
      panelClass: ['snack-exito']
    });
  }

  error(mensaje: string, duracion = 4000): void {
    this.snackBar.open(mensaje, 'Cerrar', {
      duration: duracion,
      horizontalPosition: 'end',
      verticalPosition: 'top',
      panelClass: ['snack-error']
    });
  }

  info(mensaje: string, duracion = 3000): void {
    this.snackBar.open(mensaje, 'Cerrar', {
      duration: duracion,
      horizontalPosition: 'end',
      verticalPosition: 'top',
      panelClass: ['snack-info']
    });
  }
}

// ============================================================
// PeriodoService  –  estado global del periodo académico
// ============================================================
@Injectable({ providedIn: 'root' })
export class PeriodoService {

  private periodo$ = new BehaviorSubject<string>('Cargando...');

  constructor(private http: HttpClient) {}
  getListaPeriodos(): Observable<string[]> {
    return this.http.get<string[]>(`${environment.apiUrl}/periodos`);
  }

  getPeriodoActivoBackend(): Observable<{periodo: string}> {
    return this.http.get<{periodo: string}>(`${environment.apiUrl}/periodos/activo`);
  }
  getPeriodoActivo(): Observable<string> {
    return this.periodo$.asObservable();
  }

  getPeriodoActivoValue(): string {
    return this.periodo$.getValue();
  }

  setPeriodoActivo(valor: string): void {
    this.periodo$.next(valor);
  }
}
