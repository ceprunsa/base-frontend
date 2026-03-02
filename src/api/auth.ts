import { apiClient } from "./client";
import type { UserProfile } from "../types";

export const authApi = {
  /**
   * Establece la sesión en el backend a partir del token de Supabase
   * @param accessToken Token de acceso obtenido de Supabase
   */
  createSession: async (
    accessToken: string,
  ): Promise<{ user: UserProfile }> => {
    return apiClient("/auth/session", {
      method: "POST",
      body: JSON.stringify({ access_token: accessToken }),
    });
  },

  /**
   * Cierra la sesión en el backend (limpia cookies)
   */
  logout: async (): Promise<void> => {
    return apiClient("/auth/logout", {
      method: "POST",
    });
  },

  /**
   * Obtiene la información básica del usuario actual
   */
  getMe: async (): Promise<UserProfile> => {
    return apiClient("/me");
  },
};
