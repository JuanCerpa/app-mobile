import { Component, OnInit, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { 
  IonicModule, 
  ToastController, 
  LoadingController,
  AlertController 
} from '@ionic/angular';
import { supabase } from '../../core/supabase.client';
import { v4 as uuid } from 'uuid';
import { AuthService } from '../../core/services/auth.service';
import { Subscription } from 'rxjs';
import { Router } from '@angular/router';
import { Camera, CameraResultType, CameraSource, Photo } from '@capacitor/camera';
import { registerPlugin } from '@capacitor/core';
const Wallpaper = registerPlugin('WallpaperPlugin') as any;

interface Imagen {
  nombre: string;
  url: string;
  path: string;
  fechaCreacion: Date;
  tamaño?: number;
  isLoading?: boolean;
  hasError?: boolean;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, IonicModule],
  templateUrl: './home.page.html'
})
export class HomePage implements OnInit {
  userId = 'demo-user-id';
  selectedFile: File | null = null;
  selectedImage: Imagen | null = null;
  isUploading = false;
  isLoading = false;
  imagenes: Imagen[] = [];
  fondoActual: Imagen | null = null;

  private readonly FONDO_KEY = 'wallpaper_fondo_actual';
  private userSub: Subscription | null = null;

  constructor(
    private toastCtrl: ToastController,
    private loadingCtrl: LoadingController,
    private alertCtrl: AlertController,
    @Inject(PLATFORM_ID) private platformId: any,
    private auth: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      this.cargarFondoActual();
      this.cargarImagenes();
    }
    // subscribe to auth user to set userId and load profile image
    this.userSub = this.auth.user$.subscribe(user => {
      if (user && user.uid) {
        this.userId = user.uid;
        // load profile from localStorage
        try {
          const raw = localStorage.getItem(`user_profile_${user.uid}`);
          if (raw) {
            const profile = JSON.parse(raw);
            if (profile && profile.image) {
              // add as fondoActual preview (not setting system wallpaper)
              const img: Imagen = {
                nombre: 'perfil',
                url: profile.image,
                path: `profile_${user.uid}`,
                fechaCreacion: new Date(),
              };
              // prepend profile image to imagenes
              this.imagenes = [img, ...this.imagenes.filter(i => i.path !== img.path)];
            }
          }
        } catch (e) {
          console.warn('No se pudo leer perfil local', e);
        }
      }
    });
  }

  ngOnDestroy() {
    if (this.userSub) this.userSub.unsubscribe();
  }

  getProfileImage(): string | null {
    try {
      const raw = localStorage.getItem(`user_profile_${this.userId}`);
      if (!raw) return null;
      const profile = JSON.parse(raw);
      return profile?.image || null;
    } catch (e) {
      return null;
    }
  }

  async logout() {
    try {
      await this.auth.logout();
    } catch (e) {
      console.warn('Logout error', e);
    }
    this.router.navigate(['/login']);
  }

  private cargarFondoActual() {
    try {
      const fondoGuardado = localStorage.getItem(this.FONDO_KEY);
      if (fondoGuardado) {
        this.fondoActual = JSON.parse(fondoGuardado);
        this.aplicarFondoALaVista();
      }
    } catch (error) {
      console.error('Error al cargar el fondo actual:', error);
      localStorage.removeItem(this.FONDO_KEY);
    }
  }

  // Método principal para aplicar el fondo a toda la aplicación
  private aplicarFondoALaVista() {
    if (!isPlatformBrowser(this.platformId)) return;

    const appRoot = document.querySelector('ion-app') || document.body;
    const ionContentElements = document.querySelectorAll('ion-content');
    
    if (this.fondoActual) {
      // Aplicar fondo al ion-app o body principal
      appRoot.style.setProperty('--background', `url('${this.fondoActual.url}')`);
      appRoot.style.setProperty('--background-size', 'cover');
      appRoot.style.setProperty('--background-position', 'center');
      appRoot.style.setProperty('--background-repeat', 'no-repeat');
      
      // Aplicar a todos los ion-content
      ionContentElements.forEach(content => {
        (content as HTMLElement).style.setProperty('--background', `url('${this.fondoActual?.url}')`);
        (content as HTMLElement).style.setProperty('--background-size', 'cover');
        (content as HTMLElement).style.setProperty('--background-position', 'center');
        (content as HTMLElement).style.setProperty('--background-repeat', 'no-repeat');
      });

      // Agregar clase para estilos adicionales
      appRoot.classList.add('has-custom-background');
      
    } else {
      // Remover el fondo personalizado
      appRoot.style.removeProperty('--background');
      appRoot.style.removeProperty('--background-size');
      appRoot.style.removeProperty('--background-position');
      appRoot.style.removeProperty('--background-repeat');
      
      // Remover de todos los ion-content
      ionContentElements.forEach(content => {
        (content as HTMLElement).style.removeProperty('--background');
        (content as HTMLElement).style.removeProperty('--background-size');
        (content as HTMLElement).style.removeProperty('--background-position');
        (content as HTMLElement).style.removeProperty('--background-repeat');
      });

      // Remover clase
      appRoot.classList.remove('has-custom-background');
    }
  }

  esFondoActual(imagen: Imagen): boolean {
    return this.fondoActual?.path === imagen.path;
  }

  async establecerComoFondo(imagen: Imagen) {
    // Legacy: ahora abrimos opciones nativas para aplicar wallpaper (home/lock/both)
    await this.abrirOpcionesFondo(imagen);
  }

  selectImage(imagen: Imagen) {
    this.selectedImage = imagen;
  }

  async abrirOpcionesFondo(imagen: Imagen) {
    const alert = await this.alertCtrl.create({
      header: 'Aplicar como fondo',
      message: 'Elige dónde aplicar la imagen',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Principal', handler: () => this.applyImageNative(imagen, 'home') },
        { text: 'Bloqueo', handler: () => this.applyImageNative(imagen, 'lock') },
        { text: 'Ambos', handler: () => this.applyImageNative(imagen, 'both') }
      ]
    });
    await alert.present();
  }

  private async applyImageNative(imagen: Imagen, which: 'home' | 'lock' | 'both') {
    try {
      if (Wallpaper && Wallpaper.requestMediaPermission) {
        await Wallpaper.requestMediaPermission();
      }

      const imagePath = imagen.url;
      const res = await Wallpaper.setWallpaper({ imagePath, which });
      if (res && (res as any).value) {
        await this.mostrarToast('✅ Fondo aplicado nativamente', 'success');
      } else {
        await this.mostrarToast('Cambio intentado, verifica en dispositivo', 'warning');
      }
    } catch (err: any) {
      console.error('Error applying native wallpaper', err);
      await this.mostrarToast('❌ Error al aplicar wallpaper: ' + (err?.message || err), 'danger');
    }
  }

  async quitarFondo() {
    try {
      localStorage.removeItem(this.FONDO_KEY);
      this.fondoActual = null;
      this.aplicarFondoALaVista();
      
      await this.mostrarToast('✅ Fondo removido correctamente', 'success');
      this.imagenes = [...this.imagenes];
      
    } catch (error: any) {
      console.error('Error al quitar el fondo:', error);
      await this.mostrarToast('❌ Error al quitar el fondo', 'danger');
    }
  }

  // ... (el resto de los métodos permanecen igual)
  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;

    this.selectedFile = input.files[0];
    
    if (!this.selectedFile.type.startsWith('image/')) {
      this.mostrarToast('Por favor, selecciona un archivo de imagen válido', 'danger');
      this.selectedFile = null;
      return;
    }

    if (this.selectedFile.size > 5 * 1024 * 1024) {
      this.mostrarToast('La imagen no debe superar los 5MB', 'danger');
      this.selectedFile = null;
      return;
    }
  }

  async subirImagen() {
    if (!this.selectedFile) return;

    this.isUploading = true;
    const loading = await this.mostrarLoading('Subiendo imagen...');

    try {
      const fileExtension = this.selectedFile.name.split('.').pop();
      const fileName = `${uuid()}.${fileExtension}`;
      const filePath = `${this.userId}/${fileName}`;

      const { data, error } = await supabase.storage
        .from('wallpaperbucket')
        .upload(filePath, this.selectedFile, {
          cacheControl: '3600',
          upsert: false,
        });

      if (error) throw error;

      await this.mostrarToast('✅ Imagen subida correctamente!', 'success');
      
      this.selectedFile = null;
      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      if (fileInput) fileInput.value = '';

      await this.cargarImagenes();

    } catch (err: any) {
      console.error('Error al subir imagen:', err);
      await this.mostrarToast(`❌ Error al subir imagen: ${err.message}`, 'danger');
    } finally {
      this.isUploading = false;
      await loading.dismiss();
    }
  }

  async cargarImagenes() {
    this.isLoading = true;

    try {
      const { data: listData, error: listError } = await supabase.storage
        .from('wallpaperbucket')
        .list(this.userId, {
          limit: 100,
          offset: 0,
          sortBy: { column: 'created_at', order: 'desc' }
        });

      if (listError) throw listError;

      if (!listData || listData.length === 0) {
        this.imagenes = [];
        return;
      }

      const imagenesPromises = listData.map(async (file) => {
        const { data: urlData } = supabase.storage
          .from('wallpaperbucket')
          .getPublicUrl(`${this.userId}/${file.name}`);

        return {
          nombre: file.name,
          url: urlData.publicUrl,
          path: `${this.userId}/${file.name}`,
          fechaCreacion: new Date(file.created_at),
          tamaño: file.metadata?.['size'],
          isLoading: true,
          hasError: false
        };
      });

      this.imagenes = await Promise.all(imagenesPromises);

    } catch (err: any) {
      console.error('Error al cargar imágenes:', err);
      await this.mostrarToast(`❌ Error al cargar imágenes: ${err.message}`, 'danger');
    } finally {
      this.isLoading = false;
    }
  }

  onImageLoading(imagen: Imagen) {
    imagen.isLoading = false;
    imagen.hasError = false;
  }

  onImageError(imagen: Imagen) {
    imagen.isLoading = false;
    imagen.hasError = true;
  }

  async descargarImagen(imagen: Imagen) {
    try {
      const { data, error } = await supabase.storage
        .from('wallpaperbucket')
        .download(imagen.path);

      if (error) throw error;

      const url = window.URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url;
      link.download = imagen.nombre;
      link.click();
      window.URL.revokeObjectURL(url);

      await this.mostrarToast('✅ Imagen descargada correctamente', 'success');
    } catch (err: any) {
      console.error('Error al descargar imagen:', err);
      await this.mostrarToast(`❌ Error al descargar imagen: ${err.message}`, 'danger');
    }
  }

  async eliminarImagen(imagen: Imagen) {
    const esFondoActual = this.esFondoActual(imagen);
    
    const mensaje = esFondoActual 
      ? `¿Estás seguro de que quieres eliminar "${imagen.nombre}"? Esta imagen está establecida como fondo y también se removerá.`
      : `¿Estás seguro de que quieres eliminar "${imagen.nombre}"?`;

    const alert = await this.alertCtrl.create({
      header: 'Confirmar eliminación',
      message: mensaje,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Eliminar',
          handler: async () => {
            await this.eliminarImagenConfirmado(imagen, esFondoActual)
          }
        }
      ]
    });

    await alert.present();
  }

  // Take photo using Capacitor Camera (if available)
  async takePhoto() {
    try {
      const photo: Photo = await Camera.getPhoto({
        quality: 80,
        resultType: CameraResultType.Uri,
        source: CameraSource.Camera
      });

      // Convert to usable path (webPath or path)
      const imagePath = (photo as any).path || (photo as any).webPath || null;
      if (!imagePath) {
        await this.mostrarToast('No se obtuvo la imagen', 'danger');
        return;
      }

      // Store as preview imagen (not uploading)
      const fileName = `camera_${Date.now()}.jpg`;
      const img: Imagen = { nombre: fileName, url: imagePath, path: `${this.userId}/${fileName}`, fechaCreacion: new Date() };
      this.imagenes = [img, ...this.imagenes];
      this.selectedFile = null; // clear file input
      await this.mostrarToast('Foto tomada (lista para aplicar)', 'success');
    } catch (e) {
      console.warn('Camera error', e);
      await this.mostrarToast('No se pudo tomar la foto', 'danger');
    }
  }

  // Apply the currently selected or first image as wallpaper using the native plugin
  async applySelectedAs(which: 'home' | 'lock' | 'both') {
    // find the first preview image (profile or camera) or the fondoActual
    let imageToUse: Imagen | null = null;
    if (this.imagenes && this.imagenes.length > 0) {
      imageToUse = this.imagenes[0];
    } else if (this.fondoActual) {
      imageToUse = this.fondoActual;
    }

    if (!imageToUse) {
      await this.mostrarToast('No hay imagen seleccionada para aplicar', 'warning');
      return;
    }

    try {
      // request permission if needed
      if (Wallpaper && Wallpaper.requestMediaPermission) {
        await Wallpaper.requestMediaPermission();
      }

      // Call native plugin with imagePath (content:// or webPath)
      const imagePath = imageToUse.url;
      const res = await Wallpaper.setWallpaper({ imagePath, which });
      if (res && (res as any).value) {
        await this.mostrarToast('✅ Fondo aplicado nativamente', 'success');
      } else {
        await this.mostrarToast('El cambio fue intentado, verifica en el dispositivo', 'warning');
      }
    } catch (err: any) {
      console.error('Error applying wallpaper natively', err);
      await this.mostrarToast('❌ Error al aplicar wallpaper: ' + (err?.message || err), 'danger');
    }
  }

  private async eliminarImagenConfirmado(imagen: Imagen, esFondoActual: boolean) {
    const loading = await this.mostrarLoading('Eliminando imagen...');

    try {
      const { error } = await supabase.storage
        .from('wallpaperbucket')
        .remove([imagen.path]);

      if (error) throw error;

      if (esFondoActual) {
        await this.quitarFondo();
      }

      await this.mostrarToast('✅ Imagen eliminada correctamente', 'success');
      this.imagenes = this.imagenes.filter(img => img.path !== imagen.path);

    } catch (err: any) {
      console.error('Error al eliminar imagen:', err);
      await this.mostrarToast(`❌ Error al eliminar imagen: ${err.message}`, 'danger');
    } finally {
      await loading.dismiss();
    }
  }

  private async mostrarToast(mensaje: string, color: 'success' | 'danger' | 'warning') {
    const toast = await this.toastCtrl.create({
      message: mensaje,
      duration: 3000,
      color: color,
      position: 'top'
    });
    await toast.present();
  }

  private async mostrarLoading(mensaje: string) {
    const loading = await this.loadingCtrl.create({
      message: mensaje,
      spinner: 'crescent'
    });
    await loading.present();
    return loading;
  }
}