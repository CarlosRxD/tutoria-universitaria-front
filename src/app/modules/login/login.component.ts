import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {

  correo   = '';
  password = '';

  mostrarPass = signal(false);
  cargando    = signal(false);
  error       = signal<string | null>(null);

  private redirectTo = '/dashboard';

  constructor(
    private auth: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    const qp = this.route.snapshot.queryParamMap;
    const redirect = qp.get('redirect');
    if (redirect && redirect !== '/login') this.redirectTo = redirect;

    if (qp.get('reason') === 'expired') {
      this.error.set('Tu sesión expiró. Inicia sesión de nuevo.');
    }

    // Si ya está autenticado, mándalo directo al dashboard.
    if (this.auth.isAuthenticated()) {
      this.router.navigateByUrl(this.redirectTo);
    }
  }

  toggleMostrarPass() {
    this.mostrarPass.update(v => !v);
  }

  onSubmit() {
    if (this.cargando()) return;
    this.error.set(null);

    const correo   = this.correo.trim();
    const password = this.password;

    if (!correo || !password) {
      this.error.set('Ingresa correo y contraseña.');
      return;
    }

    this.cargando.set(true);
    this.auth.login({ correo, password }).subscribe({
      next: () => {
        this.cargando.set(false);
        this.router.navigateByUrl(this.redirectTo);
      },
      error: (err) => {
        this.cargando.set(false);
        const msg = err?.error?.error
          ?? (err?.status === 0
                ? 'No se pudo conectar con el servidor.'
                : 'Correo o contraseña incorrectos.');
        this.error.set(msg);
      }
    });
  }
}
