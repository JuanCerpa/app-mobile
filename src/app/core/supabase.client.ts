// src/app/core/supabase.client.ts
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://ywykoskwdcnuhjorzoon.supabase.co'; // 👈 cambia por tu URL
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl3eWtvc2t3ZGNudWhqb3J6b29uIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg1ODg3NzQsImV4cCI6MjA3NDE2NDc3NH0.Q7LTLxS92kLpmtNkbhUUeQOmEVjhm6Qf113sJBsVUgQ'; // 👈 cambia por tu anon key

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
