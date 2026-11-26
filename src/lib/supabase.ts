// src/lib/supabase.ts — Supabase auth client for Astro+Cloudflare Pages
import { createClient } from '@supabase/supabase-js';

// Environment variables (set via wrangler env or Cloudflare Dashboard)
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

// Create client based on credentials availability
const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : {
      auth: {
        signUp: async () => ({ error: { message: 'Supabase not configured' } }),
        signIn: async () => ({ error: { message: 'Supabase not configured' } }),
        signOut: async () => ({ error: { message: 'Supabase not configured' } }),
        getUser: async () => ({ data: { user: null }, error: null }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      },
    };

export default supabase;
