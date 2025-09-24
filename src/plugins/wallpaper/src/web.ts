import { WebPlugin } from '@capacitor/core';
import type { SetWallpaperOptions, SetWallpaperResult, WallpaperPlugin } from './definitions';

export class WallpaperWeb extends WebPlugin implements WallpaperPlugin {
  constructor() {
    super();
  }

  async setWallpaper(options: SetWallpaperOptions): Promise<SetWallpaperResult> {
    console.warn('Wallpaper plugin: setWallpaper is not implemented on Web.');
    return { value: false };
  }

  async requestMediaPermission(): Promise<void> {
    console.warn('Wallpaper plugin: requestMediaPermission is not required on Web.');
    return;
  }
}
