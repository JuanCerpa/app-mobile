// src/app/pages/register/register.page.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import {
  IonContent,
  IonItem,
  IonInput,
  IonLabel,
  IonButton,
  IonGrid,
  IonRow,
  IonCol
} from '@ionic/angular/standalone';
import { AuthService } from '../../core/services/auth.service';
import { Router } from '@angular/router';
import { ToastController } from '@ionic/angular';

@Component({
  selector: 'app-register',
  templateUrl: './register.page.html',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonContent,
    IonItem,
    IonInput,
    IonLabel,
    IonButton,
    IonGrid,
    IonRow,
    IonCol,
    
  ]
})
export class RegisterPage {
  // Allow letters (including accents) and spaces only for names
  private namePattern = "^[A-Za-zÀ-ÖØ-öø-ÿ\s]+$";

  form = this.fb.group({
    firstName: ['', [Validators.required, Validators.pattern(this.namePattern)]],
    lastName: ['', [Validators.required, Validators.pattern(this.namePattern)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  selectedImageBase64: string | null = null;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private toastCtrl: ToastController
  ) {}

  onFileChange(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length) {
      const file = input.files[0];
      const reader = new FileReader();
      reader.onload = () => {
        this.selectedImageBase64 = String(reader.result);
      };
      reader.readAsDataURL(file);
    }
  }

  async register() {
    if (this.form.invalid) {
      const t = await this.toastCtrl.create({ message: 'Por favor completa los campos correctamente', duration: 1500 });
      await t.present();
      return;
    }

    const { firstName, lastName, email, password } = this.form.value as any;

    try {
      const user = await this.auth.register(email!, password!);

      // store profile in localStorage keyed by uid so each user has their own images
      try {
        const profile = {
          uid: user.uid,
          firstName: firstName,
          lastName: lastName,
          email: email,
          image: this.selectedImageBase64 || null,
        };
        localStorage.setItem(`user_profile_${user.uid}`, JSON.stringify(profile));
      } catch (e) {
        console.warn('No se pudo guardar perfil localmente', e);
      }

      const toast = await this.toastCtrl.create({ message: 'Cuenta creada correctamente', duration: 1800 });
      await toast.present();
      this.router.navigate(['/login']);
    } catch (err: any) {
      console.error('❌ Error al registrar:', err);
      const t = await this.toastCtrl.create({ message: 'Error al crear la cuenta: ' + (err?.message || err), duration: 2500 });
      await t.present();
    }
  }

  cancel() {
    this.router.navigate(['/login']);
  }
}
