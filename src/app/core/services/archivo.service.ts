import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ArchivoService {

  private readonly url = `${environment.apiUrl}/archivos`;

  constructor(private http: HttpClient) {}

  importarDocentes(file: File): Observable<string> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<string>(`${this.url}/importar/docentes`, form);
  }

  importarAlumnos(file: File): Observable<string> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<string>(`${this.url}/importar/alumnos`, form);
  }

  descargarOficio(docenteId: number, periodo: string): Observable<Blob> {
    return this.http.get(
      `${this.url}/oficio/docente/${docenteId}/periodo/${periodo}`,
      { responseType: 'blob' }
    );
  }

  enviarOficiosTodos(periodo: string): Observable<string> {
    return this.http.post<string>(`${this.url}/enviar-oficios/periodo/${periodo}`, {});
  }

  enviarOficioDocente(docenteId: number, periodo: string): Observable<string> {
    return this.http.post<string>(`${this.url}/enviar-oficio/docente/${docenteId}/periodo/${periodo}`, {});
  }
  descargarConstancia(docenteId: number, periodo: string): Observable<Blob> {
    const url = `${this.url}/constancia/docente/${docenteId}/periodo/${periodo}`;
    return this.http.get(url, { responseType: 'blob' });
  }
  descargarOficiosZip(periodo: string): Observable<Blob> {
    return this.http.get(
      `${this.url}/oficios-zip/periodo/${periodo}`,
      { responseType: 'blob' }
    );
  }

  descargarConstanciasZip(periodo: string): Observable<Blob> {
    return this.http.get(
      `${this.url}/constancias-zip/periodo/${periodo}`,
      { responseType: 'blob' }
    );
  }
  /**
   * Envía constancia por correo a un docente específico
   */
  enviarConstanciaDocente(docenteId: number, periodo: string): Observable<any> {
    const url = `${this.url}/enviar-constancia/docente/${docenteId}/periodo/${periodo}`;
    return this.http.post(url, {});
  }

  /**
   * Envía constancias a TODOS los docentes que completaron su informe
   */
  enviarConstanciasTodos(periodo: string): Observable<string> {
    const url = `${this.url}/enviar-constancias/periodo/${periodo}`;
    return this.http.post(url, {}, { responseType: 'text' });
  }
}
