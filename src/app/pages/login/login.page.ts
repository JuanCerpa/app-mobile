import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    IonicModule, // 👈 necesario para usar ion-input, ion-button, etc.
  ]
})
export class LoginPage {
  email = '';
  password = '';
  loading = false;
  errorMessage = '';

  constructor(private auth: AuthService, public router: Router) {}

  async login() {
    this.errorMessage = '';
    this.loading = true;
    try {
      const user = await this.auth.login(this.email, this.password);
      console.log('✅ Usuario logueado:', user);
      this.router.navigate(['/home']); // 👈 redirige al home
    } catch (err: any) {
      console.error('❌ Error al iniciar sesión:', err);
      this.errorMessage = this.getErrorMessage(err.code);
    } finally {
      this.loading = false;
    }
  }

  private getErrorMessage(code: string): string {
    switch (code) {
      case 'auth/invalid-credential':
        return 'Email o contraseña incorrectos';
      case 'auth/user-not-found':
        return 'No existe una cuenta con este email';
      case 'auth/wrong-password':
        return 'Contraseña incorrecta';
      case 'auth/too-many-requests':
        return 'Demasiados intentos. Intenta más tarde';
      default:
        return 'Error al iniciar sesión. Intenta de nuevo';
    }
  }
}
