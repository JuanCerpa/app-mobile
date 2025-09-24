export interface SetWallpaperOptions {
  imagePath?: string;
  base64?: string;
  /** "home" | "lock" | "both" */
  which?: string;
}

export interface SetWallpaperResult {
  value: boolean;
}

export interface WallpaperPlugin {
  setWallpaper(options: SetWallpaperOptions): Promise<SetWallpaperResult>;
  requestMediaPermission(): Promise<void>;
}
