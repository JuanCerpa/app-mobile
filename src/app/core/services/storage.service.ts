// src/app/core/services/storage.service.ts
import { Injectable } from '@angular/core';
import { supabase } from '../supabase.client';
import { v4 as uuid } from 'uuid';

@Injectable({ providedIn: 'root' })
export class StorageService {
  async uploadFile(file: File, userId: string) {

    const { data, error } = await supabase.storage
      .from('wallpapers') // 👈 nombre del bucket en Supabase
      .upload(`${userId}/${uuid()}`, file, {
        cacheControl: '3600',
        upsert: true,
      });

    if (error) throw error;
    return data;
  }
}
