// src/app/core/services/data-cache.service.ts
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, forkJoin, of } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';

import { DocenteService } from './docente.service';
import { AlumnoService } from './alumno.service';
import { AsignacionService } from './asignacion.service';
import { Docente, Alumno, Asignacion } from '../models/tutoria.models';

/**
 * 🎯 SERVICIO DE CACHÉ GLOBAL
 *
 * Carga los datos UNA vez y los mantiene en memoria.
 * Los componentes leen de aquí → carga instantánea.
 */
@Injectable({ providedIn: 'root' })
export class DataCacheService {

  // ─── Estado en memoria (BehaviorSubjects) ─────────────────
  private docentesSubject = new BehaviorSubject<Docente[]>([]);
  private alumnosSubject = new BehaviorSubject<Alumno[]>([]);
  private asignacionesSubject = new BehaviorSubject<Asignacion[]>([]);

  private loadingSubject = new BehaviorSubject<boolean>(false);
  private lastLoadTime = 0;

  // ─── Observables públicos (read-only) ─────────────────────
  readonly docentes$ = this.docentesSubject.asObservable();
  readonly alumnos$ = this.alumnosSubject.asObservable();
  readonly asignaciones$ = this.asignacionesSubject.asObservable();
  readonly loading$ = this.loadingSubject.asObservable();

  constructor(
    private docenteService: DocenteService,
    private alumnoService: AlumnoService,
    private asignacionService: AsignacionService
  ) {}

  // ─── Cargar TODOS los datos (se llama desde Dashboard) ────
  cargarTodo(periodo: string, forzar = false): Observable<{
    docentes: Docente[];
    alumnos: Alumno[];
    asignaciones: Asignacion[];
  }> {
    const ahora = Date.now();
    const CACHE_TTL = 5 * 60 * 1000; // 5 minutos

    // Si hay datos frescos y no se fuerza, retornar caché
    if (!forzar && (ahora - this.lastLoadTime) < CACHE_TTL && this.docentesSubject.value.length > 0) {
      console.log('✅ [DataCache] Usando datos en caché');
      return of({
        docentes: this.docentesSubject.value,
        alumnos: this.alumnosSubject.value,
        asignaciones: this.asignacionesSubject.value
      });
    }

    console.log('🔄 [DataCache] Cargando datos desde API...');
    this.loadingSubject.next(true);

    return forkJoin({
      docentes: this.docenteService.getConTutorados(periodo),
      alumnos: this.alumnoService.getAll(),
      asignaciones: this.asignacionService.getPorPeriodo(periodo)
    }).pipe(
      tap(({ docentes, alumnos, asignaciones }) => {
        this.docentesSubject.next(docentes);
        this.alumnosSubject.next(alumnos);
        this.asignacionesSubject.next(asignaciones);
        this.lastLoadTime = Date.now();
        this.loadingSubject.next(false);
        console.log('✅ [DataCache] Datos cargados:', { docentes: docentes.length, alumnos: alumnos.length, asignaciones: asignaciones.length });
      }),
      catchError(err => {
        console.error('❌ [DataCache] Error cargando datos:', err);
        this.loadingSubject.next(false);
        return of({ docentes: [], alumnos: [], asignaciones: [] });
      })
    );
  }

  // ─── Getters síncronos (para acceso directo) ──────────────
  getDocentesValue(): Docente[] {
    return this.docentesSubject.value;
  }

  getAlumnosValue(): Alumno[] {
    return this.alumnosSubject.value;
  }

  getAsignacionesValue(): Asignacion[] {
    return this.asignacionesSubject.value;
  }

  // ─── Invalidar caché (después de sincronización) ──────────
  invalidar(): void {
    this.lastLoadTime = 0;
    console.log('🗑️ [DataCache] Caché invalidada');
  }

  // ─── Verificar si hay datos en caché ──────────────────────
  tieneDatos(): boolean {
    return this.docentesSubject.value.length > 0 ||
      this.alumnosSubject.value.length > 0;
  }
}
