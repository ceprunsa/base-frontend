"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { usersApi } from "../api/users";
import { useAuthStore } from "../store/authStore";
import { ApiError } from "../api/client";
import type { User, UsersHookReturn, UserProfile } from "../types";
import toast from "react-hot-toast";

// ─────────────────────────────────────────────
// Helper: manejo de errores con logout si 401
// ─────────────────────────────────────────────

const handleMutationError = async (error: unknown) => {
  if (error instanceof ApiError) {
    if (error.isUnauthorized) {
      toast.error(error.message || "Sesión expirada. Inicia sesión nuevamente.");
      await useAuthStore.getState().logout();
      return;
    }
    if (error.isForbidden) {
      toast.error("No tienes permisos para realizar esta acción.");
      return;
    }
    if (error.isNotFound) {
      toast.error("El recurso solicitado no fue encontrado.");
      return;
    }
    if (error.isServerError) {
      toast.error("Error en el servidor. Intenta nuevamente en unos momentos.");
      return;
    }
    toast.error(error.message);
    return;
  }
  toast.error("Error inesperado. Intenta nuevamente.");
};

// ─────────────────────────────────────────────
// Hook principal
// ─────────────────────────────────────────────

export const useUsers = (userId?: string): UsersHookReturn => {
  const queryClient = useQueryClient();
  const { createUser } = useAuthStore();

  // Convertir UserProfile del backend al formato User del frontend
  const mapBackendUser = (profile: UserProfile): User => {
    const mainRole = profile.roles?.[0]?.key || "USER";
    return {
      id: profile.id,
      email: profile.email,
      displayName: profile.full_name,
      photoURL: profile.photoURL,
      role: mainRole.toLowerCase() as "admin" | "user",
      full_name: profile.full_name,
      status: profile.status,
      roles: profile.roles,
      createdAt: profile.createdAt,
    };
  };

  // Listar usuarios
  const getUsers = async (): Promise<User[]> => {
    const response = await usersApi.listUsers(1, 100);
    return response.data.map(mapBackendUser);
  };

  // Obtener usuario por ID
  const getUserById = async (id?: string): Promise<User | null> => {
    if (!id) return null;
    const response = await usersApi.listUsers(1, 100);
    const profile = response.data.find((u) => u.id === id);
    if (!profile) return null;
    return mapBackendUser(profile);
  };

  // Crear/invitar usuario
  const saveUser = async (userData: Partial<User>): Promise<Partial<User>> => {
    if (!userData.email) {
      throw new Error("El correo electrónico es requerido");
    }
    await createUser(userData);
    return userData;
  };

  // Eliminar usuario o invitación
  const deleteUser = async (identifier: string): Promise<string> => {
    await usersApi.deleteUser(identifier);
    return identifier;
  };

  // Cambiar rol de usuario
  const updateUserRole = async ({
    id,
    roleKey,
  }: {
    id: string;
    roleKey: string;
  }): Promise<UserProfile> => {
    return await usersApi.updateRole(id, roleKey);
  };

  // ─── React Query ───────────────────────────────

  const usersQuery = useQuery({
    queryKey: ["users"],
    queryFn: getUsers,
  });

  const userByIdQuery = useQuery({
    queryKey: ["users", userId],
    queryFn: () => getUserById(userId),
    enabled: !!userId,
  });

  const rolesQuery = useQuery({
    queryKey: ["roles"],
    queryFn: () => usersApi.listRoles(),
  });

  const saveUserMutation = useMutation({
    mutationFn: saveUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: handleMutationError,
  });

  const updateRoleMutation = useMutation({
    mutationFn: updateUserRole,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: handleMutationError,
  });

  const deleteUserMutation = useMutation({
    mutationFn: deleteUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: handleMutationError,
  });

  return {
    users: usersQuery.data || [],
    isLoading: usersQuery.isLoading,
    isError: usersQuery.isError,
    error: usersQuery.error as Error | null,
    userByIdQuery,
    rolesQuery: {
      data: rolesQuery.data || [],
      isLoading: rolesQuery.isLoading,
    },
    saveUser: saveUserMutation.mutateAsync,
    updateUserRole: updateRoleMutation.mutateAsync,
    deleteUser: deleteUserMutation.mutateAsync,
    isSaving: saveUserMutation.isPending,
    isUpdatingRole: updateRoleMutation.isPending,
    isDeleting: deleteUserMutation.isPending,
  };
};
