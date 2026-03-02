import { supabase } from "./config";

/**
 * Limpia la caché de Supabase y fuerza una recarga de la sesión
 * Útil para solucionar problemas de sesión persistente
 */
export const clearSupabaseCache = async () => {
  try {
    // Limpiar la caché de localStorage
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith("sb-")) {
        localStorage.removeItem(key);
      }
    }

    // Forzar cierre de sesión en Supabase
    await supabase.auth.signOut({ scope: "global" });

    return true;
  } catch (error) {
    console.error("Error al limpiar caché de Supabase:", error);
    return false;
  }
};

/**
 * Verifica y refresca la sesión actual si es necesario
 * @returns La sesión actual o null si no hay sesión
 */
export const refreshSession = async () => {
  try {
    // Verificar si hay una sesión activa
    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession();

    if (sessionError) {
      console.error("Error al obtener la sesión:", sessionError);
      return null;
    }

    if (!sessionData.session) {
      console.log("No hay sesión activa");
      return null;
    }

    // Si la sesión está por expirar (menos de 1 hora), refrescarla
    const expiresAt = sessionData.session.expires_at;
    const now = Math.floor(Date.now() / 1000);
    const oneHour = 60 * 60;

    if (expiresAt && expiresAt - now < oneHour) {
      console.log("Refrescando sesión...");
      const { data: refreshData, error: refreshError } =
        await supabase.auth.refreshSession();

      if (refreshError) {
        console.error("Error al refrescar la sesión:", refreshError);
        return sessionData.session;
      }

      return refreshData.session;
    }

    return sessionData.session;
  } catch (error) {
    console.error("Error inesperado al refrescar la sesión:", error);
    return null;
  }
};
