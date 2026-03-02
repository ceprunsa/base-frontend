import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Supabase URL and Anon Key must be provided");
}

// Configuración explícita para persistencia de sesión
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true, // Asegurar que la sesión persista
    storageKey: "sb-auth-token", // Clave para almacenar el token
    autoRefreshToken: true, // Refrescar automáticamente el token
    detectSessionInUrl: true, // Detectar sesión en URL (para OAuth)
    storage: localStorage, // Usar localStorage explícitamente
  },
});
