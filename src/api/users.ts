import { apiClient } from "./client";
import type { UserProfile, PaginatedResponse, Role } from "../types";

export const usersApi = {
  /**
   * Obtiene el perfil detallado del usuario actual
   */
  getProfile: async (): Promise<UserProfile> => {
    return apiClient("/me");
  },

  /**
   * Lista usuarios (paginado) - Solo ADMIN
   */
  listUsers: async (
    page: number = 1,
    limit: number = 20,
  ): Promise<PaginatedResponse<UserProfile>> => {
    return apiClient(`/users?page=${page}&limit=${limit}`);
  },

  /**
   * Invita/Crea un usuario - Solo ADMIN
   */
  inviteUser: async (email: string, roleKey: string): Promise<UserProfile> => {
    return apiClient("/users", {
      method: "POST",
      body: JSON.stringify({ email, roleKey }),
    });
  },

  /**
   * Cambia el rol de un usuario - Solo ADMIN
   */
  updateRole: async (id: string, roleKey: string): Promise<UserProfile> => {
    return apiClient(`/users/${id}/role`, {
      method: "PATCH",
      body: JSON.stringify({ roleKey }),
    });
  },

  /**
   * Elimina un usuario - Solo ADMIN
   */
  deleteUser: async (id: string): Promise<{ success: boolean }> => {
    return apiClient(`/users/${id}`, {
      method: "DELETE",
    });
  },

  /**
   * Lista todos los roles disponibles - Solo ADMIN
   */
  listRoles: async (): Promise<Role[]> => {
    return apiClient("/roles");
  },
};
