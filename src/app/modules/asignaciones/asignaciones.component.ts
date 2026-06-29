import { Component, OnInit, OnDestroy, ViewChild } from '@angular/core';
import { CommonModule }                from '@angular/common';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator }   from '@angular/material/paginator';
import { MatSortModule, MatSort }      from '@angular/material/sort';
import { MatFormFieldModule }          from '@angular/material/form-field';
import { MatSelectModule }             from '@angular/material/select';
import { MatIconModule }               from '@angular/material/icon';
import { MatButtonModule }             from '@angular/material/button';
import { MatProgressSpinnerModule }    from '@angular/material/progress-spinner';
import { Subscription }                from 'rxjs';
import { switchMap }                   from 'rxjs/operators';

import { AsignacionService } from '@core/services/asignacion.service';
import { ArchivoService }    from '@core/services/archivo.service';
import { PeriodoService, NotificacionService } from '@core/services/util.services';
import { Asignacion, TipoAsignacion }  from '@core/models/tutoria.models';
import {HttpClient} from '@angular/common/http';
import {environment} from '../../../environments/environment';
import {DataCacheService} from '@core/services/data-cache.service';

@Component({
  selector: 'app-asignaciones',
  templateUrl: './asignaciones.component.html',
  styleUrls:   ['./asignaciones.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatSelectModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule
  ]
})
export class AsignacionesComponent implements OnInit, OnDestroy {

  displayedColumns = ['alumno', 'matricula', 'docente', 'tipo', 'estado', 'fecha'];
  dataSource!: MatTableDataSource<Asignacion>;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort)      sort!: MatSort;
  periodoCambioAbierto = false;
  loading    = true;
  procesando = false;
  periodo    = '';

  private allAsignaciones: Asignacion[] = [];
  private sub = new Subscription();

  constructor(
    private asignacionService: AsignacionService,
    private archivoService:    ArchivoService,
    private periodoService:    PeriodoService,
    private notificacion:      NotificacionService,
    private http: HttpClient,
    private dataCache: DataCacheService
  ) {}

  ngOnInit(): void {
    this.sub.add(
      this.http.get<{abierta: boolean}>(`${environment.apiUrl}/web/estado-ventana`).subscribe({
        next: (res) => {
          this.periodoCambioAbierto = res.abierta;
        },
        error: (err) => {
          console.error('No se pudo obtener el estado de la ventana', err);
          this.periodoCambioAbierto = false; // Por seguridad, si falla, lo dejamos cerrado
        }
      })
    );
    this.sub.add(
      this.periodoService.getPeriodoActivo().pipe(
        switchMap(periodo => {
          this.periodo = periodo;
          this.loading = true;
          return this.asignacionService.getPorPeriodo(periodo);
        })
      ).subscribe(asignaciones => {
        this.allAsignaciones = asignaciones;
        this.dataSource = new MatTableDataSource(asignaciones);
        setTimeout(() => {
          this.dataSource.paginator = this.paginator;
          this.dataSource.sort      = this.sort;
        });
        this.loading = false;
      })
    );
  }
  abrirPeriodoCambio(): void {
    this.procesando = true;
    this.http.post<{exito: boolean, mensaje: string, abierta: boolean}>(`${environment.apiUrl}/web/estado-ventana`, { abierta: true })
      .subscribe({
        next: (res) => {
          this.periodoCambioAbierto = res.abierta;
          this.notificacion.exito(res.mensaje);
          this.procesando = false;
        },
        error: () => {
          this.notificacion.error('Error al iniciar el periodo');
          this.procesando = false;
        }
      });
  }

  cerrarPeriodoCambio(): void {
    this.procesando = true;
    this.notificacion.info('Cerrando periodo y procesando asignaciones…');

    // 1. Primero cerramos la ventana en la base de datos
    this.http.post<{abierta: boolean}>(`${environment.apiUrl}/web/estado-ventana`, { abierta: false })
      .subscribe({
        next: (res) => {
          this.periodoCambioAbierto = res.abierta; // El botón regresa a "Iniciar"

          // 2. Luego disparamos el proceso que reparte a los alumnos
          this.asignacionService.procesarAsignaciones(this.periodo).subscribe({
            next: mensaje => {
              this.notificacion.exito(mensaje);

              // 🚨 ESTA ES LA CLAVE 🚨
              // Obligamos al sistema a borrar la memoria vieja.
              // Así, cuando cambies a la pestaña Docentes o Alumnos, descargarán la BD fresca.
              this.dataCache.invalidar();

              this.procesando = false;

              // Recargar tabla de esta pantalla
              this.asignacionService.getPorPeriodo(this.periodo).subscribe(data => {
                this.allAsignaciones = data;
                this.dataSource = new MatTableDataSource(data);
                setTimeout(() => { this.dataSource.paginator = this.paginator; this.dataSource.sort = this.sort; });
              });
            },
            error: () => {
              this.notificacion.error('Error al procesar asignaciones');
              this.procesando = false;
            }
          });
        }
      });
  }
  ngOnDestroy(): void { this.sub.unsubscribe(); }

  // ─── etiquetas ────────────────────────────────────────────
  tipoEtiqueta(tipo: string): string {
    const map: Record<string, string> = {
      ELECCION_ALUMNO:   'Elección alumno',
      CONTINUIDAD:       'Continuidad',
      ALEATORIO_CARRERA: 'Misma carrera',
      ALEATORIO_AFIN:    'Carrera afín',
      ALEATORIO_GLOBAL:  'Cualquier carrera'
    };
    return map[tipo] ?? tipo;
  }

  tipoCss(tipo: string): string {
    if (tipo === 'ELECCION_ALUMNO') return 'eleccion';
    if (tipo === 'CONTINUIDAD')     return 'continuidad';
    return 'aleatorio';
  }

  descargarOficiosMasivo(): void {
    this.procesando = true;
    this.notificacion.info('Generando ZIP de oficios, espera un momento…');

    this.archivoService.descargarOficiosZip(this.periodo).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Oficios_Tutorados_${this.periodo}.zip`;
        a.click();
        URL.revokeObjectURL(url);
        this.notificacion.exito('ZIP de oficios descargado correctamente');
        this.procesando = false;
      },
      error: () => {
        this.notificacion.error('Error al generar el ZIP de oficios');
        this.procesando = false;
      }
    });
  }

  descargarConstanciasMasivo(): void {
    this.procesando = true;
    this.notificacion.info('Generando ZIP de constancias, espera un momento…');

    this.archivoService.descargarConstanciasZip(this.periodo).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Constancias_${this.periodo}.zip`;
        a.click();
        URL.revokeObjectURL(url);
        this.notificacion.exito('ZIP de constancias descargado correctamente');
        this.procesando = false;
      },
      error: () => {
        this.notificacion.error('Error al generar el ZIP de constancias');
        this.procesando = false;
      }
    });
  }

  enviarTodosOficios(): void {
    this.procesando = true;
    this.notificacion.info('Enviando oficios…');
    this.archivoService.enviarOficiosTodos(this.periodo).subscribe({
      next:  mensaje => { this.notificacion.exito(mensaje); this.procesando = false; },
      error: ()      => { this.notificacion.error('Error al enviar'); this.procesando = false; }
    });
  }
  enviarConstancias(): void {
    this.procesando = true;
    this.notificacion.info('Enviando constancias de participación…');

    this.archivoService.enviarConstanciasTodos(this.periodo).subscribe({
      next: (mensaje) => {
        this.notificacion.exito(mensaje || 'Constancias enviadas exitosamente');
        this.procesando = false;
      },
      error: () => {
        this.notificacion.error('Error al enviar constancias');
        this.procesando = false;
      }
    });
  }
}
