import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { Docente } from '../models/tutoria.models';

@Injectable({ providedIn: 'root' })
export class DocenteService {

  private readonly url = `${environment.apiUrl}/docentes`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<Docente[]> {
    return this.http.get<Docente[]>(this.url).pipe(
      catchError(err => { console.error('[DocenteService] getAll →', err); return of([]); })
    );
  }

  getActivos(): Observable<Docente[]> {
    return this.http.get<Docente[]>(`${this.url}/activos`).pipe(
      catchError(err => { console.error('[DocenteService] getActivos →', err); return of([]); })
    );
  }

  getPorCarrera(carreraId: number): Observable<Docente[]> {
    return this.http.get<Docente[]>(`${this.url}/carrera/${carreraId}`).pipe(
      catchError(err => { console.error('[DocenteService] getPorCarrera →', err); return of([]); })
    );
  }
  actualizarDocente(id: number, datos: Partial<Docente>): Observable<Docente> {
    return this.http.put<Docente>(`${this.url}/${id}`, datos).pipe(
      catchError(err => {
        console.error('[DocenteService] actualizarDocente →', err);
        throw err;
      })
    );
  }
  /**
   * Retorna docentes con campo tutoradosActuales para un periodo.
   * Si el endpoint /periodo/{periodo} no existe en el backend,
   * cae al fallback que retorna getActivos() con tutoradosActuales = 0.
   */
  getConTutorados(periodo: string): Observable<Docente[]> {
    return this.http.get<Docente[]>(`${this.url}/periodo/${periodo}`).pipe(
      catchError(err => {
        console.warn('[DocenteService] getConTutorados falló, fallback a getAll →', err);
        // ✅ CORRECCIÓN: Ahora trae a TODOS (Activos, Bajas, Sabáticos)
        return this.getAll().pipe(
          catchError(() => of([])),
        );
      })
    );
  }
}
