"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { usersApi } from "../api/users";
import { useAuth } from "./useAuth";
import type { User, UsersHookReturn, UserProfile } from "../types";

export const useUsers = (userId?: string): UsersHookReturn => {
  const queryClient = useQueryClient();
  const { createUser } = useAuth();

  // Función para transformar el perfil del backend al formato del frontend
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

  // Obtener todos los usuarios (ajustado a la API backend)
  const getUsers = async (): Promise<User[]> => {
    const response = await usersApi.listUsers(1, 100);
    return response.data.map(mapBackendUser);
  };

  // Obtener un usuario por ID
  const getUserById = async (id?: string): Promise<User | null> => {
    if (!id) return null;
    const response = await usersApi.listUsers(1, 100);
    const profile = response.data.find((u) => u.id === id);
    if (!profile) return null;
    return mapBackendUser(profile);
  };

  // Crear o actualizar usuario
  const saveUser = async (userData: Partial<User>): Promise<Partial<User>> => {
    if (!userData.email) {
      throw new Error("El correo electrónico es requerido");
    }
    try {
      await createUser(userData);
      return userData;
    } catch (error) {
      console.error("Error en saveUser:", error);
      throw error;
    }
  };

  // Eliminar usuario o invitación
  const deleteUser = async (identifier: string): Promise<string> => {
    // identifier puede ser ID o Email
    await usersApi.deleteUser(identifier);
    return identifier;
  };

  // Cambiar el rol de un usuario
  const updateUserRole = async ({
    id,
    roleKey,
  }: {
    id: string;
    roleKey: string;
  }): Promise<UserProfile> => {
    return await usersApi.updateRole(id, roleKey);
  };

  // React Query hooks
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
  });

  const updateRoleMutation = useMutation({
    mutationFn: updateUserRole,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: deleteUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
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
