import { Component, computed, inject } from '@angular/core';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatListModule } from '@angular/material/list';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { filter, map, startWith } from 'rxjs/operators';
import { toSignal } from '@angular/core/rxjs-interop';
import { PeriodoService } from './core/services/util.services';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule, RouterModule, MatIconModule, MatButtonModule,
    MatListModule, MatSelectModule, MatFormFieldModule
  ],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent {

  // ── Servicios inyectados con inject() para poder usarlos en inicializadores de campo
  readonly auth           = inject(AuthService);
  private readonly router = inject(Router);
  private readonly periodoService = inject(PeriodoService);

  menuItems = [
    { label: 'Dashboard',    icon: 'dashboard',       link: '/dashboard' },
    { label: 'Docentes',     icon: 'person',          link: '/docentes' },
    { label: 'Alumnos',      icon: 'people',          link: '/alumnos' },
    { label: 'Asignaciones', icon: 'assignment_ind',  link: '/asignaciones' },
   // { label: 'Solicitudes de Tutor', icon: 'group_add', link: '/solicitudes-tutor' }
  ];

  periodos: string[] = [];
  periodoActivo = '';

  /** URL actual como signal — para decidir si ocultamos el shell. */
  private currentUrl = toSignal(
    this.router.events.pipe(
      filter(e => e instanceof NavigationEnd),
      map((e: any) => e.urlAfterRedirects as string),
      startWith(this.router.url)
    ),
    { initialValue: this.router.url }
  );

  /** Oculta sidebar + navbar en la pantalla de login. */
  mostrarShell = computed(() => !this.currentUrl().startsWith('/login'));

  /** Exponer el usuario actual al template. */
  usuario = this.auth.currentUser;

  constructor() {
    this.periodoService.setPeriodoActivo(this.periodoActivo);
  }

  ngOnInit() {
    // 1. Cargamos la lista de opciones para el menú desplegable
    this.periodoService.getListaPeriodos().subscribe({
      next: (lista) => {
        if (lista && lista.length > 0) {
          this.periodos = lista; // Si la BD responde bien, usamos los reales
        } else {
          // SALVAVIDAS: Si la BD responde vacío, usamos estos por defecto
          this.periodos = ['2024-2025-B', '2025-2026-A', '2025-2026-B'];
        }
      },
      error: (err) => {
        console.error('Error cargando lista de periodos', err);
        // SALVAVIDAS: Si el backend da error (500), usamos estos por defecto
        this.periodos = ['2024-2025-B', '2025-2026-A', '2025-2026-B'];
      }
    });

    // 2. Cargamos el periodo oficial en curso y se lo pasamos a toda la app
    this.periodoService.getPeriodoActivoBackend().subscribe({
      next: (res) => {
        const periodo = res.periodo || this.periodos.at(-1) || '2025-2026-B';
        this.periodoActivo = periodo;
        this.periodoService.setPeriodoActivo(periodo);
      },
      error: (err) => {
        console.error('Error cargando periodo activo', err);
        // SALVAVIDAS
        const fallback = this.periodos.at(-1) || '2025-2026-B';
        this.periodoActivo = fallback;
        this.periodoService.setPeriodoActivo(fallback);
      }
    });
  }

  cambiarPeriodo(nuevo: string) {
    this.periodoActivo = nuevo;
    this.periodoService.setPeriodoActivo(nuevo);
  }

  cerrarSesion() {
    this.auth.logout();
  }
}
