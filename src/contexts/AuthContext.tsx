"use client";

import {
  createContext,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from "react";
import { supabase } from "../supabase/config";
import type { User, UserProfile } from "../types";
import type { Session } from "@supabase/supabase-js";
import { authApi } from "../api/auth";
import { usersApi } from "../api/users";

// Exportamos el tipo para que pueda ser importado por otros archivos
export interface AuthContextType {
  user: User | null;
  loading: boolean;
  session: Session | null;
  initialized: boolean;
  loginWithGoogle: () => Promise<boolean | undefined>;
  logout: () => Promise<void>;
  createUser: (userData: Partial<User>) => Promise<boolean | undefined>;
  isAdmin: boolean;
}

export const AuthContext = createContext<AuthContextType | null>(null);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [session, setSession] = useState<Session | null>(null);
  const [initialized, setInitialized] = useState<boolean>(false);
  const lastSyncedToken = useRef<string | null>(null);

  // Función para transformar el perfil del backend al formato del frontend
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

  // Función para obtener el perfil del usuario desde el backend
  const fetchUserProfile = async (email?: string) => {
    try {
      console.log("Obteniendo perfil de usuario desde el backend...");

      // Ahora /me trae toda la información necesaria (id, full_name, email, roles, etc.)
      const profile = await authApi.getMe();

      if (profile) {
        console.log("Perfil de usuario obtenido:", profile);
        setUser(mapBackendUser(profile, email));
      } else {
        console.warn("No se encontró sesión en el backend");
        setUser(null);
      }
    } catch (error) {
      console.error("Error al obtener perfil desde el backend:", error);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  // Sincronizar con el backend
  useEffect(() => {
    // Configurar el listener de cambios de autenticación
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, newSession) => {
        console.log(`Evento de Supabase: ${event}`);

        if (
          (event === "SIGNED_IN" || event === "INITIAL_SESSION") &&
          newSession
        ) {
          // Evitar sincronizaciones duplicadas para el mismo token
          if (lastSyncedToken.current === newSession.access_token) {
            console.log("Token ya sincronizado, omitiendo llamada duplicada");
            return;
          }

          console.log(
            `Usuario ${event === "INITIAL_SESSION" ? "con sesión inicial" : "firmado"}, sincronizando con backend...`,
          );
          setSession(newSession);
          lastSyncedToken.current = newSession.access_token;

          try {
            // 1. Sincronizar con el backend (ESTABLECER COOKIE)
            await authApi.createSession(newSession.access_token);

            // 2. Obtener el perfil (USAR COOKIE)
            await fetchUserProfile(newSession.user.email);

            // 3. Marcar como inicializado
            setInitialized(true);
          } catch (error) {
            console.error("Error al sincronizar sesión en el backend:", error);
            if (event === "SIGNED_IN") {
              // Si falla la creación de sesión explícita, limpiamos
              await logout();
            } else {
              setLoading(false);
              setInitialized(true);
            }
          }
        } else if (event === "SIGNED_OUT") {
          console.log("Usuario cerró sesión en Supabase, limpiando backend...");
          setUser(null);
          setSession(null);
          setLoading(false);
          setInitialized(true);
        } else if (event === "TOKEN_REFRESHED" && newSession) {
          console.log("Token refrescado, actualizando sesión backend...");
          setSession(newSession);
          try {
            await authApi.createSession(newSession.access_token);
          } catch (error) {
            console.error("Error al refrescar sesión en backend:", error);
          } finally {
            setLoading(false);
            setInitialized(true);
          }
        } else {
          // Caso por defecto (p.ej. no hay sesión inicial)
          if (!newSession) {
            setLoading(false);
            setInitialized(true);
          }
        }
      },
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Función para iniciar sesión con Google
  const loginWithGoogle = async () => {
    try {
      console.log("Iniciando sesión con Google...");
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/dashboard`,
        },
      });

      if (error) throw error;
      return true;
    } catch (error) {
      console.error("Error al iniciar sesión con Google:", error);
      throw error;
    }
  };

  // Función de logout
  const logout = async () => {
    try {
      console.log("Cerrando sesión en backend y Supabase...");
      setLoading(true);

      // 1. Cerrar sesión en backend (limpia cookies)
      try {
        await authApi.logout();
      } catch (e) {
        console.warn(
          "Error al cerrar sesión en el backend (continuando...):",
          e,
        );
      }

      // 2. Cerrar sesión en Supabase
      await supabase.auth.signOut();

      // Limpiar el estado
      setUser(null);
      setSession(null);
    } catch (error) {
      console.error("Error inesperado al cerrar sesión:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Función para crear un usuario (Ahora a través del backend)
  const createUser = async (userData: Partial<User>) => {
    try {
      if (!userData.email) {
        throw new Error("El correo electrónico es requerido");
      }

      const roleKey = userData.role === "admin" ? "ADMIN" : "USER";

      // Llamamos al backend para invitar/crear usuario
      await usersApi.inviteUser(userData.email, roleKey);

      console.log(`Usuario invitado con éxito: ${userData.email}`);
      return true;
    } catch (error) {
      console.error("Error al crear usuario:", error);
      throw error;
    }
  };

  const value: AuthContextType = {
    user,
    loading,
    session,
    initialized,
    loginWithGoogle,
    logout,
    createUser,
    isAdmin: user?.role === "admin",
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
