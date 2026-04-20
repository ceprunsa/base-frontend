import { create } from "zustand";
import { supabase } from "../supabase/config";
import { authApi } from "../api/auth";
import { usersApi } from "../api/users";
import { ApiError } from "../api/client";
import type { User, UserProfile } from "../types";
import type { Session } from "@supabase/supabase-js";
import toast from "react-hot-toast";

// ─────────────────────────────────────────────
// Tipos del store
// ─────────────────────────────────────────────

interface AuthState {
  user: User | null;
  session: Session | null;
  loading: boolean;
  initialized: boolean;
  isAdmin: boolean;

  // Acciones públicas
  loginWithGoogle: () => Promise<boolean | undefined>;
  logout: () => Promise<void>;
  createUser: (userData: Partial<User>) => Promise<boolean | undefined>;

  // Acciones internas (también expuestas para que main.tsx pueda iniciar)
  startAuthListener: () => () => void;
  _setUser: (user: User | null) => void;
  _setSession: (session: Session | null) => void;
  _setLoading: (loading: boolean) => void;
  _setInitialized: (initialized: boolean) => void;
}

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

/** Convierte el perfil del backend al formato User del frontend */
const mapBackendUser = (profile: UserProfile, email?: string): User => {
  const mainRole = profile.roles?.[0]?.key || "USER";
  return {
    id: profile.id,
    email: email || profile.email || "",
    displayName: profile.full_name,
    photoURL: profile.photoURL,
    role: mainRole.toLowerCase() as "admin" | "user",
    full_name: profile.full_name,
    status: profile.status,
    roles: profile.roles,
  };
};

/**
 * Maneja un ApiError y muestra el toast apropiado.
 * Retorna true si el error fue un 401 (sesión expirada).
 */
const handleApiError = (error: unknown): boolean => {
  if (error instanceof ApiError) {
    if (error.isUnauthorized) {
      toast.error(error.message || "Sesión expirada. Por favor, inicia sesión nuevamente.");
      return true; // señal para hacer logout
    }
    if (error.isForbidden) {
      toast.error("No tienes permisos para realizar esta acción.");
      return false;
    }
    if (error.isNotFound) {
      toast.error("El recurso solicitado no fue encontrado.");
      return false;
    }
    if (error.isServerError) {
      toast.error("Error en el servidor. Intenta nuevamente en unos momentos.");
      return false;
    }
    // Otro error 4xx con mensaje del backend
    toast.error(error.message);
    return false;
  }
  // Error de red u otro desconocido
  toast.error("Error de conexión. Verifica tu red e intenta nuevamente.");
  return false;
};

// ─────────────────────────────────────────────
// Store
// ─────────────────────────────────────────────

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  session: null,
  loading: true,
  initialized: false,
  isAdmin: false,

  _setUser: (user) =>
    set({ user, isAdmin: user?.role === "admin" }),
  _setSession: (session) => set({ session }),
  _setLoading: (loading) => set({ loading }),
  _setInitialized: (initialized) => set({ initialized }),

  // ────────────────────────────────────────
  // Iniciar el listener de Supabase
  // Se llama una sola vez desde main.tsx
  // ────────────────────────────────────────
  startAuthListener: () => {
    const lastSyncedToken = { current: null as string | null };

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, newSession) => {
        const { logout } = get();
        console.log(`[Auth] Evento Supabase: ${event}`);

        if (
          (event === "SIGNED_IN" || event === "INITIAL_SESSION") &&
          newSession
        ) {
          // Evitar sincronizaciones duplicadas para el mismo token
          if (lastSyncedToken.current === newSession.access_token) {
            console.log("[Auth] Token ya sincronizado, omitiendo duplicado");
            return;
          }

          set({ session: newSession });
          lastSyncedToken.current = newSession.access_token;

          try {
            // 1. Crear sesión en el backend (establece cookie)
            await authApi.createSession(newSession.access_token);

            // 2. Obtener perfil del usuario (usa cookie)
            const profile = await authApi.getMe();
            set({
              user: mapBackendUser(profile, newSession.user.email),
              isAdmin: profile.roles?.[0]?.key?.toLowerCase() === "admin",
              loading: false,
              initialized: true,
            });
          } catch (error) {
            console.error("[Auth] Error al sincronizar sesión:", error);
            const is401 = handleApiError(error);

            if (event === "SIGNED_IN" || is401) {
              await logout();
            } else {
              set({ loading: false, initialized: true });
            }
          }
        } else if (event === "SIGNED_OUT") {
          console.log("[Auth] Usuario cerró sesión, limpiando estado...");
          set({
            user: null,
            session: null,
            isAdmin: false,
            loading: false,
            initialized: true,
          });
        } else if (event === "TOKEN_REFRESHED" && newSession) {
          console.log("[Auth] Token refrescado, actualizando sesión...");
          set({ session: newSession });
          try {
            await authApi.createSession(newSession.access_token);
          } catch (error) {
            console.error("[Auth] Error al refrescar sesión en backend:", error);
            const is401 = handleApiError(error);
            if (is401) await logout();
          } finally {
            set({ loading: false, initialized: true });
          }
        } else {
          if (!newSession) {
            set({ loading: false, initialized: true });
          }
        }
      },
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  },

  // ────────────────────────────────────────
  // Login con Google
  // ────────────────────────────────────────
  loginWithGoogle: async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/dashboard`,
        },
      });
      if (error) throw error;
      return true;
    } catch (error) {
      console.error("[Auth] Error al iniciar sesión con Google:", error);
      throw error;
    }
  },

  // ────────────────────────────────────────
  // Logout
  // ────────────────────────────────────────
  logout: async () => {
    try {
      set({ loading: true });

      // 1. Cerrar sesión en el backend (limpia cookies)
      try {
        await authApi.logout();
      } catch (e) {
        console.warn("[Auth] Error al cerrar sesión en backend (continuando):", e);
      }

      // 2. Cerrar sesión en Supabase
      await supabase.auth.signOut();

      set({
        user: null,
        session: null,
        isAdmin: false,
      });
    } catch (error) {
      console.error("[Auth] Error inesperado al cerrar sesión:", error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  // ────────────────────────────────────────
  // Crear/invitar usuario
  // ────────────────────────────────────────
  createUser: async (userData: Partial<User>) => {
    try {
      if (!userData.email) {
        throw new Error("El correo electrónico es requerido");
      }
      const roleKey = userData.role === "admin" ? "ADMIN" : "USER";
      await usersApi.inviteUser(userData.email, roleKey);
      console.log(`[Auth] Usuario invitado con éxito: ${userData.email}`);
      return true;
    } catch (error) {
      console.error("[Auth] Error al crear usuario:", error);
      throw error;
    }
  },
}));
