import { Component, OnInit, OnDestroy, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms'; // ← NUEVO: Necesario para los inputs
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Subscription, combineLatest } from 'rxjs';
import { MatMenuModule } from '@angular/material/menu';
import { DataCacheService } from '@core/services/data-cache.service';
import { ArchivoService } from '@core/services/archivo.service';
import { DocenteService } from '@core/services/docente.service'; // ← NUEVO
import { PeriodoService, NotificacionService } from '@core/services/util.services';
import { Docente } from '@core/models/tutoria.models';

@Component({
  selector: 'app-docentes',
  templateUrl: './docentes.component.html',
  styleUrls: ['./docentes.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule, // ← NUEVO
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatMenuModule
  ]
})
export class DocentesComponent implements OnInit, OnDestroy {

  displayedColumns = ['nombre', 'correo', 'carrera', 'estado', 'tutorados', 'acciones'];
  dataSource!: MatTableDataSource<Docente>;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  loading = false;
  estadoFiltro = '';
  periodo = '';
  searchQuery = '';
  // ─── VARIABLES PARA MODO EDICIÓN ───
  editingId: number | null = null;
  originalData: Partial<Docente> = {};

  private allDocentes: Docente[] = [];
  private sub = new Subscription();

  constructor(
    private dataCache: DataCacheService,
    private archivoService: ArchivoService,
    private docenteService: DocenteService, // ← INYECTADO
    private periodoService: PeriodoService,
    private notificacion: NotificacionService
  ) {}

  ngOnInit(): void {
    this.sub.add(
      combineLatest([
        this.dataCache.docentes$,
        this.dataCache.alumnos$,      // 👈 Traemos a los alumnos
        this.dataCache.asignaciones$, // 👈 Traemos las asignaciones
        this.periodoService.getPeriodoActivo()
      ]).subscribe(([docentes, alumnos, asignaciones, periodo]) => {
        this.periodo = periodo;
        if (docentes.length === 0 && !this.dataCache.tieneDatos()) {
          this.loading = true;
          return;
        }
        this.loading = false;

        // 1. Mapeamos a los alumnos para saber rápido de qué carrera son
        const carrerasAlumnos: Record<number, string> = {};
        alumnos.forEach(a => {
          carrerasAlumnos[a.id!] = a.carreraActual || '';
        });

        // 2. Agrupamos a los alumnos bajo el ID de su maestro asignado
        const tutoradosPorDocente: Record<number, any[]> = {};
        asignaciones.forEach(asig => {
          if (!tutoradosPorDocente[asig.docenteId]) {
            tutoradosPorDocente[asig.docenteId] = [];
          }
          tutoradosPorDocente[asig.docenteId].push({
            nombre: asig.nombreAlumno,
            carrera: carrerasAlumnos[asig.alumnoId] || ''
          });
        });

        // 3. Enriquecemos la lista de maestros adjuntándoles sus alumnos reales
        this.allDocentes = docentes.map(d => ({
          ...d,
          listaTutorados: tutoradosPorDocente[d.id!] || []
        })) as any[]; // Usamos "any" porque le estamos inyectando una nueva propiedad

        // 4. Aplicamos el filtro para mostrar activos por defecto
        this.filtrarPorEstado('ACTIVO');
      })
    );
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  // ─── LÓGICA DE EDICIÓN EN LÍNEA ───
  iniciarEdicion(docente: Docente): void {
    this.editingId = docente.id;
    // Guardamos una copia por si el usuario le da a "Cancelar"
    this.originalData = { correo: docente.correo, estado: docente.estado };
  }

  cancelarEdicion(docente: Docente): void {
    // Restauramos los valores originales
    docente.correo = this.originalData.correo!;
    docente.estado = this.originalData.estado!;
    this.editingId = null;
  }

  guardarEdicion(docente: Docente): void {
    // Llamamos al backend para actualizar
    this.docenteService.actualizarDocente(docente.id, { correo: docente.correo, estado: docente.estado }).subscribe({
      next: () => {
        this.notificacion.exito('Docente actualizado correctamente');
        this.editingId = null;
        // Opcional: limpiar caché si quieres que se refresque desde 0
        // this.dataCache.invalidar();
      },
      error: () => {
        this.notificacion.error('Error al actualizar docente');
        this.cancelarEdicion(docente);
      }
    });
  }

  // ─── FILTROS Y OFICIOS ───
  filtrarPorEstado(estado: string): void {
    this.estadoFiltro = estado;
    this.searchQuery = '';
    const data = estado ? this.allDocentes.filter(d => d.estado === estado) : this.allDocentes;
    this.dataSource = new MatTableDataSource(data);
    this.dataSource.filter = '';
    setTimeout(() => {
      this.dataSource.paginator = this.paginator;
      this.dataSource.sort = this.sort;
    });
  }

  applyFilter(event: Event): void {
    this.dataSource.filter = (event.target as HTMLInputElement).value.trim().toLowerCase();
  }

  descargarOficio(docenteId: number): void {
    this.archivoService.descargarOficio(docenteId, this.periodo).subscribe({
      next: blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Oficio_${this.periodo}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
        this.notificacion.exito('PDF descargado');
      },
      error: () => this.notificacion.error('Error al descargar oficio')
    });
  }

  enviarOficio(docenteId: number): void {
    // ✅ Mostrar mensaje inmediato de "Procesando..."
    this.notificacion.info('Enviando oficio por correo...');

    this.archivoService.enviarOficioDocente(docenteId, this.periodo).subscribe({
      next: (response: any) => {
        // ✅ Backend retorna inmediatamente con mensaje de "procesando"
        this.notificacion.exito(
          response.mensaje || 'El oficio está siendo enviado. El correo llegará en breve.'
        );
      },
      error: (error) => {
        // ❌ Solo muestra error si realmente falló al INICIAR el envío
        this.notificacion.error('Error al iniciar el envío del oficio');
        console.error('Error:', error);
      }
    });
  }
  descargarConstancia(docenteId: number): void {
    this.archivoService.descargarConstancia(docenteId, this.periodo).subscribe({
      next: blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Constancia_${this.periodo}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
        this.notificacion.exito('Constancia descargada');
      },
      error: () => this.notificacion.error('Error al descargar constancia')
    });
  }

  enviarConstancia(docenteId: number): void {
    this.notificacion.info('Enviando constancia por correo...');

    this.archivoService.enviarConstanciaDocente(docenteId, this.periodo).subscribe({
      next: (response: any) => {
        this.notificacion.exito(
          response.mensaje || 'La constancia está siendo enviada.'
        );
      },
      error: () => this.notificacion.error('Error al enviar la constancia')
    });
  }
  getEstadoStyle(estado: string | undefined | null): string {
    if (!estado) return 'background: #f1f5f9; color: #64748b; border: 1px solid #e2e8f0;'; // Gris por defecto

    const e = estado.toUpperCase();

    if (e === 'ACTIVO')
      return 'background: #d1fae5; color: #065f46; border: 1px solid #a7f3d0;'; // Verde

    if (e === 'SABATICO' || e === 'SABÁTICO')
      return 'background: #fef3c7; color: #92400e; border: 1px solid #fde68a;'; // Amarillo

    if (e === 'INHABIL' || e === 'INHÁBIL')
      return 'background: #fce7f3; color: #9d174d; border: 1px solid #fbcfe8;'; // Rosa

    if (e === 'BAJA')
      return 'background: #f1f5f9; color: #64748b; border: 1px solid #e2e8f0;'; // Gris

    return 'background: #f3f4f6; color: #374151; border: 1px solid #d1d5db;';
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
