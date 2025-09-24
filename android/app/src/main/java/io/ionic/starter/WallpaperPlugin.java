package io.ionic.starter;

import android.Manifest;
import android.app.Activity;
import android.app.WallpaperManager;
import android.content.ContentResolver;
import android.content.Context;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Build;
import android.util.Base64;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.PluginMethod;

import java.io.IOException;
import java.io.InputStream;

@CapacitorPlugin(name = "WallpaperPlugin")
public class WallpaperPlugin extends Plugin {

    private static final int REQUEST_CODE_READ_MEDIA = 1001;
    private PluginCall savedCall = null;
    private String savedMethod = null;

    @PluginMethod
    public void requestMediaPermission(PluginCall call) {
        if (hasReadPermission()) {
            call.resolve();
            return;
        }

        this.savedCall = call;
        this.savedMethod = "requestMediaPermission";
        requestReadPermission();
    }

    @PluginMethod
    public void setWallpaper(PluginCall call) {
        String imagePath = call.getString("imagePath");
        String base64 = call.getString("base64");
    String which = call.getString("which");
        if (which == null) which = "home";

        
        if ((imagePath != null && !imagePath.isEmpty()) && !hasReadPermission()) {
            this.savedCall = call;
            this.savedMethod = "setWallpaper";
            requestReadPermission();
            return;
        }

        try {
            Bitmap bitmap = null;

            if (base64 != null && !base64.isEmpty()) {
                byte[] decoded = Base64.decode(base64, Base64.DEFAULT);
                bitmap = BitmapFactory.decodeByteArray(decoded, 0, decoded.length);
            } else if (imagePath != null && !imagePath.isEmpty()) {
                if (imagePath.startsWith("content://")) {
                    ContentResolver resolver = getContext() != null ? getContext().getContentResolver() : null;
                    if (resolver == null) {
                        call.reject("Context unavailable to open content URI");
                        return;
                    }
                    try (InputStream is = resolver.openInputStream(Uri.parse(imagePath))) {
                        if (is == null) {
                            call.reject("Failed to open image stream");
                            return;
                        }
                        bitmap = BitmapFactory.decodeStream(is);
                    }
                } else if (imagePath.startsWith("file://")) {
                    String path = imagePath.replaceFirst("^file://", "");
                    bitmap = BitmapFactory.decodeFile(path);
                } else {
                    bitmap = BitmapFactory.decodeFile(imagePath);
                }
            }

            if (bitmap == null) {
                call.reject("No image provided or failed to decode image");
                return;
            }

            WallpaperManager manager = WallpaperManager.getInstance(getContext());

            int flag = WallpaperManager.FLAG_SYSTEM;
            if ("lock".equalsIgnoreCase(which)) {
                flag = WallpaperManager.FLAG_LOCK;
            } else if ("both".equalsIgnoreCase(which)) {
                flag = WallpaperManager.FLAG_SYSTEM | WallpaperManager.FLAG_LOCK;
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                manager.setBitmap(bitmap, null, true, flag);
            } else {
                if (flag == WallpaperManager.FLAG_SYSTEM) {
                    manager.setBitmap(bitmap);
                } else {
                    call.reject("Setting lockscreen wallpaper is not supported on this Android version");
                    return;
                }
            }

            call.resolve();
        } catch (IOException e) {
            call.reject("Failed to set wallpaper: " + e.getMessage());
        } catch (Exception e) {
            call.reject("Unexpected error: " + e.getMessage());
        }
    }

    private boolean hasReadPermission() {
        Context ctx = getContext();
        if (ctx == null) return false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return ContextCompat.checkSelfPermission(ctx, Manifest.permission.READ_MEDIA_IMAGES) == PackageManager.PERMISSION_GRANTED;
        } else {
            return ContextCompat.checkSelfPermission(ctx, Manifest.permission.READ_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED;
        }
    }

    private void requestReadPermission() {
        Activity activity = getActivity();
        if (activity == null) {
            if (this.savedCall != null) {
                this.savedCall.reject("Activity not available to request permissions");
                this.savedCall = null;
            }
            return;
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ActivityCompat.requestPermissions(activity, new String[]{Manifest.permission.READ_MEDIA_IMAGES}, REQUEST_CODE_READ_MEDIA);
        } else {
            ActivityCompat.requestPermissions(activity, new String[]{Manifest.permission.READ_EXTERNAL_STORAGE}, REQUEST_CODE_READ_MEDIA);
        }
    }


    public void handleOnRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
    // handle permission result locally
        if (requestCode == REQUEST_CODE_READ_MEDIA) {
            boolean granted = false;
            if (grantResults != null && grantResults.length > 0) {
                granted = grantResults[0] == PackageManager.PERMISSION_GRANTED;
            }

            if (this.savedCall != null) {
                PluginCall call = this.savedCall;
                String method = this.savedMethod;
                this.savedCall = null;
                this.savedMethod = null;

                if (granted) {
                    if ("setWallpaper".equals(method)) {
                        try {
                            setWallpaper(call);
                            return;
                        } catch (Exception e) {
                            call.reject("Failed after permission granted: " + e.getMessage());
                            return;
                        }
                    } else {

                        call.resolve();
                        return;
                    }
                } else {
                    call.reject("Permission denied");
                    return;
                }
            }
        }
    }
}
