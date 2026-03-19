import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { Alumno } from '../models/tutoria.models';

@Injectable({ providedIn: 'root' })
export class AlumnoService {

  private readonly url = `${environment.apiUrl}/alumnos`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<Alumno[]> {
    return this.http.get<Alumno[]>(this.url).pipe(
      catchError(err => { console.error('[AlumnoService] getAll →', err); return of([]); })
    );
  }

  buscarPorNombre(nombre: string): Observable<Alumno[]> {
    return this.http.get<Alumno[]>(`${this.url}/buscar`, { params: { nombre } }).pipe(
      catchError(err => { console.error('[AlumnoService] buscarPorNombre →', err); return of([]); })
    );
  }

  buscarPorMatricula(matricula: string): Observable<Alumno | null> {
    return this.http.get<Alumno>(`${this.url}/matricula/${matricula}`).pipe(
      catchError(() => of(null))
    );
  }

  getPorCarrera(carreraId: number): Observable<Alumno[]> {
    return this.http.get<Alumno[]>(`${this.url}/carrera/${carreraId}`).pipe(
      catchError(err => { console.error('[AlumnoService] getPorCarrera →', err); return of([]); })
    );
  }
}
