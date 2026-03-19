import { Component, OnInit, OnDestroy, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { FormsModule } from '@angular/forms';
import { DataCacheService } from '@core/services/data-cache.service';  // ← NUEVO
import { AlumnoService } from '@core/services/alumno.service';
import { PeriodoService } from '@core/services/util.services';
import { Alumno } from '@core/models/tutoria.models';
import { Subscription, combineLatest, of } from 'rxjs';
import { switchMap, map } from 'rxjs/operators';
import {AsignacionService} from '@core/services/asignacion.service';
@Component({
  selector: 'app-alumnos',
  templateUrl: './alumnos.component.html',
  styleUrls: ['./alumnos.component.scss'],
  standalone: true,
  imports: [
    FormsModule,
    CommonModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatIconModule,
    MatProgressSpinnerModule
  ]
})
export class AlumnosComponent implements OnInit, OnDestroy {

  displayedColumns = ['nombre', 'matricula', 'carrera', 'semestre', 'correo', 'tutor'];
  dataSource!: MatTableDataSource<Alumno>;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;
  searchQuery = '';
  loading = false;  // ← Siempre false porque leemos de caché
  periodo = '';
  tutoresMap: Record<number, string> = {};
  carreras: string[] = [];

  private allAlumnos: Alumno[] = [];
  private sub = new Subscription();

  constructor(
    private dataCache: DataCacheService,     // ← NUEVO
    private alumnoService: AlumnoService,
    private asignacionService: AsignacionService,
    private periodoService: PeriodoService
  ) {}

  ngOnInit(): void {
    this.sub.add(
      combineLatest([
        this.dataCache.alumnos$,
        this.periodoService.getPeriodoActivo()
      ]).pipe(
        switchMap(([alumnos, periodo]) => {
          this.periodo = periodo;

          if (alumnos.length === 0 && !this.dataCache.tieneDatos()) {
            this.loading = true;
            return of([alumnos, [], periodo] as any);
          }
          this.loading = false;

          // ← Carga asignaciones del periodo activo directamente, no del caché
          return this.asignacionService.getPorPeriodo(periodo).pipe(
            map(asignaciones => [alumnos, asignaciones, periodo])
          );
        })
      ).subscribe(([alumnos, asignaciones, periodo]: any) => {
        this.loading = false;
        this.allAlumnos = alumnos;
        this.dataSource = new MatTableDataSource(alumnos);

        setTimeout(() => {
          this.dataSource.paginator = this.paginator;
          this.dataSource.sort = this.sort;
        });

        this.carreras = [...new Set(alumnos.map((a: Alumno) => a.carreraActual!).filter(Boolean))] as string[];
        this.carreras.sort();

        this.tutoresMap = {};
        asignaciones.forEach((a: any) => {
          this.tutoresMap[a.alumnoId] = a.nombreDocente;
        });
      })
    );
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  filtrarCarrera(carrera: string): void {
    this.searchQuery = ''; // ← 1. Limpiamos el texto del input

    const data = carrera ? this.allAlumnos.filter(a => a.carreraActual === carrera) : this.allAlumnos;
    this.dataSource = new MatTableDataSource(data);

    this.dataSource.filter = ''; // ← 2. Limpiamos el filtro interno

    // ← 3. Le volvemos a enseñar a buscar por nombre y matrícula
    this.dataSource.filterPredicate = (alumno: Alumno, filter: string) => {
      const nombre = (alumno.nombreCompleto || '').toLowerCase();
      const matricula = (alumno.matriculaActiva || '').toLowerCase();
      return nombre.includes(filter) || matricula.includes(filter);
    };

    setTimeout(() => {
      this.dataSource.paginator = this.paginator;
      this.dataSource.sort = this.sort;
    });
  }

  // ─── BÚSQUEDA OPTIMIZADA (MEMORIA LOCAL) ───
  onSearch(event: Event): void {
    const valor = (event.target as HTMLInputElement).value.trim().toLowerCase();

    // Si el usuario borra todo, regresamos a la lista completa filtrada por carrera (si hay alguna)
    if (valor === '') {
      // Usamos el filtro de carrera actual si existe
      const carreraSelect = document.querySelector('mat-select') as any;
      const carreraActiva = carreraSelect?.value || '';
      this.filtrarCarrera(carreraActiva);
      return;
    }

    // Le decimos a la tabla CÓMO debe buscar (por nombre o matrícula)
    this.dataSource.filterPredicate = (data: Alumno, filter: string) => {
      const nombre = (data.nombreCompleto || '').toLowerCase();
      const matricula = (data.matriculaActiva || '').toLowerCase();

      // Retorna true si el texto buscado está en el nombre o en la matrícula
      return nombre.includes(filter) || matricula.includes(filter);
    };

    // Aplicamos el filtro a la tabla
    this.dataSource.filter = valor;

    // Ajustamos el paginador a la primera página si encontramos resultados
    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }
  // ─── DISEÑO VISUAL DE CARRERAS ───
  getCarreraStyle(carrera: string | undefined | null): string {
    if (!carrera) return 'background: #f1f5f9; color: #64748b; border: 1px solid #e2e8f0;';

    const c = carrera.toLowerCase();

    if (c.includes('computación') || c.includes('computacion'))
      return 'background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe;'; // Azul

    if (c.includes('diseño') || c.includes('diseno'))
      return 'background: #faf5ff; color: #7e22ce; border: 1px solid #e9d5ff;'; // Morado

    if (c.includes('mecatronica') || c.includes('mecatrónica'))
      return 'background: #fff7ed; color: #c2410c; border: 1px solid #fed7aa;'; // Naranja

    if (c.includes('zootecnia'))
      return 'background: #fdf2f8; color: #be185d; border: 1px solid #fbcfe8;'; // Rosa Oscuro

    if (c.includes('agronomia') || c.includes('agronomía'))
      return 'background: #f0fdf4; color: #15803d; border: 1px solid #bbf7d0;'; // Verde

    if (c.includes('matematicas') || c.includes('matemáticas'))
      return 'background: #f8fafc; color: #0f172a; border: 1px solid #cbd5e1;'; // Pizarra

    if (c.includes('acuicultura'))
      return 'background: #ecfeff; color: #0e7490; border: 1px solid #a5f3fc;'; // Cyan

    // Color por defecto para cualquier otra carrera
    return 'background: #f3f4f6; color: #374151; border: 1px solid #d1d5db;';
  }
}
