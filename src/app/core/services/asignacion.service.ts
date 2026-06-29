import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { Asignacion, SolicitudTutorRequest } from '../models/tutoria.models';

@Injectable({ providedIn: 'root' })
export class AsignacionService {

  private readonly url = `${environment.apiUrl}/asignaciones`;

  constructor(private http: HttpClient) {}

  getPorPeriodo(periodo: string): Observable<Asignacion[]> {
    if (!periodo || periodo.trim() === '') {
      return of([]); // Asegúrate de tener importado 'of' desde 'rxjs'
    }
    return this.http.get<Asignacion[]>(`${this.url}/periodo/${periodo}`).pipe(
      catchError(err => { console.error('[AsignacionService] getPorPeriodo →', err); return of([]); })
    );
  }

  getPorDocente(docenteId: number, periodo: string): Observable<Asignacion[]> {
    return this.http.get<Asignacion[]>(`${this.url}/docente/${docenteId}/periodo/${periodo}`).pipe(
      catchError(err => { console.error('[AsignacionService] getPorDocente →', err); return of([]); })
    );
  }

  getPorCarrera(periodo: string, carreraId: number): Observable<Asignacion[]> {
    return this.http.get<Asignacion[]>(`${this.url}/periodo/${periodo}/carrera/${carreraId}`).pipe(
      catchError(err => { console.error('[AsignacionService] getPorCarrera →', err); return of([]); })
    );
  }

  solicitarTutor(solicitud: SolicitudTutorRequest): Observable<string> {
    // Backend devuelve texto plano, no JSON → forzar responseType='text'
    return this.http.post(`${this.url}/solicitar`, solicitud, { responseType: 'text' });
  }

  procesarAsignaciones(periodo: string): Observable<string> {
    // Backend devuelve texto plano ("Asignaciones procesadas exitosamente…"), no JSON.
    // Sin responseType:'text', HttpClient trata de parsear como JSON y cae al error callback
    // aunque el servidor haya respondido 200 OK.
    return this.http.post(`${this.url}/procesar/${periodo}`, {}, { responseType: 'text' });
  }
}
