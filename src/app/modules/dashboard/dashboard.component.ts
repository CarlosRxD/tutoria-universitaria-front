import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Subscription } from 'rxjs';
import { switchMap } from 'rxjs/operators';

import { DataCacheService } from '@core/services/data-cache.service';  // ← NUEVO
import { PeriodoService, NotificacionService } from '@core/services/util.services';
import { Docente, Asignacion } from '@core/models/tutoria.models';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatProgressBarModule,
    MatTableModule,
    MatTooltipModule
  ]
})
export class DashboardComponent implements OnInit, OnDestroy {

  periodo = '';
  totalDocentes = 0;
  totalAlumnos = 0;
  totalAsignaciones = 0;
  sinTutor = 0;

  cargaLoading = true;
  sincronizando = false;
  docentesDataSource: Docente[] = [];
  docenteCols = ['nombre', 'carrera', 'carga', 'estado'];

  tiposResumen: { etiqueta: string; clase: string; cantidad: number }[] = [];

  private sub = new Subscription();

  constructor(
    private http: HttpClient,
    private dataCache: DataCacheService,  // ← NUEVO
    private periodoService: PeriodoService,
    private notificacion: NotificacionService
  ) {}

  ngOnInit(): void {
    this.cargarDatos();
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  // ─── Sincronizar desde BD Espejo ──────────────────────────
  sincronizarDesdeEspejo(): void {
    this.sincronizando = true;

    this.http.post<any>(`${environment.apiUrl}/sincronizacion/espejo`, {})
      .subscribe({
        next: (resultado) => {
          this.notificacion.exito(
            `Sincronización exitosa: ${resultado.docentesActualizados} docentes, ` +
            `${resultado.alumnosActualizados} alumnos`
          );
          this.sincronizando = false;

          // ✅ Invalidar caché y recargar
          this.dataCache.invalidar();
          this.cargarDatos();
        },
        error: (err) => {
          console.error('[Dashboard] Error sincronizando:', err);
          this.notificacion.error('Error al sincronizar');
          this.sincronizando = false;
        }
      });
  }

  // ─── Cargar datos del dashboard ───────────────────────────
  // ─── Cargar datos del dashboard ───────────────────────────
  private cargarDatos(): void {
    this.sub.add(
      this.periodoService.getPeriodoActivo().pipe(
        switchMap(periodo => {
          this.periodo = periodo;
          this.cargaLoading = true;

          // ✅ Cargar TODO en el DataCache
          return this.dataCache.cargarTodo(periodo);
        })
      ).subscribe(({ docentes, alumnos, asignaciones }) => {

        // 👇 1. Filtramos para quedarnos ÚNICAMENTE con los docentes ACTIVOS
        const docentesActivos = docentes.filter(d => d.estado?.toUpperCase() === 'ACTIVO');

        // 👇 2. Actualizamos contadores (Usando la lista de activos)
        this.totalDocentes = docentesActivos.length;
        this.totalAlumnos = alumnos.length;
        this.totalAsignaciones = asignaciones.length;
        this.sinTutor = Math.max(0, alumnos.length - asignaciones.length);

        // 👇 3. Preparar tabla de docentes (Ahora solo pintará a los activos)
        this.docentesDataSource = docentesActivos.map(d => ({
          ...d,
          tutoradosActuales: d.tutoradosActuales ?? 0
        }));

        // Calcular tipos de asignación
        this.calcularTipos(asignaciones);

        this.cargaLoading = false;
      })
    );
  }

  private calcularTipos(asignaciones: Asignacion[]): void {
    const map = new Map<string, number>();
    asignaciones.forEach(a => map.set(a.tipo, (map.get(a.tipo) ?? 0) + 1));

    const meta: Record<string, { etiqueta: string; clase: string }> = {
      ELECCION_ALUMNO: { etiqueta: 'Elección alumno', clase: 'eleccion' },
      CONTINUIDAD: { etiqueta: 'Continuidad', clase: 'continuidad' },
      ALEATORIO_CARRERA: { etiqueta: 'Misma carrera', clase: 'aleatorio' },
      ALEATORIO_AFIN: { etiqueta: 'Carrera afín', clase: 'aleatorio' },
      ALEATORIO_GLOBAL: { etiqueta: 'Cualquier carrera', clase: 'aleatorio' },
    };

    this.tiposResumen = Array.from(map.entries()).map(([tipo, cantidad]) => ({
      etiqueta: meta[tipo]?.etiqueta ?? tipo,
      clase: meta[tipo]?.clase ?? 'aleatorio',
      cantidad
    }));
  }
}
