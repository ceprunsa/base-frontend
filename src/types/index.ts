// Tipos de usuario
export interface Role {
  id: string;
  key: string;
  name: string;
}

export interface User {
  id: string;
  email: string;
  displayName: string | null; // Mantenemos para compatibilidad con código existente
  photoURL?: string | null;
  role: "admin" | "user"; // Mantenemos para compatibilidad
  full_name?: string | null; // De la API backend
  status?: string; // De la API backend
  roles?: Role[]; // De la API backend
  createdAt?: string;
  createdBy?: string;
}

export interface UserProfile {
  id: string;
  full_name: string | null;
  status: string;
  roles: Role[];
  email: string;
  photoURL: string;
  createdAt?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Tipos para los hooks de usuarios
export interface UsersHookReturn {
  users: User[];
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  userByIdQuery: {
    data: User | null | undefined;
    isLoading: boolean;
    isError: boolean;
  };
  rolesQuery: {
    data: Role[];
    isLoading: boolean;
  };
  saveUser: (userData: Partial<User>) => Promise<Partial<User>>;
  updateUserRole: (params: {
    id: string;
    roleKey: string;
  }) => Promise<UserProfile>;
  deleteUser: (identifier: string) => Promise<string>;
  isSaving: boolean;
  isUpdatingRole: boolean;
  isDeleting: boolean;
}
