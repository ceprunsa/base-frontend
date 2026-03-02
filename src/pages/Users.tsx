"use client";

import { useUsers } from "../hooks/useUsers";
import { useAuth } from "../hooks/useAuth";
import toast from "react-hot-toast";
import type { User, Role } from "../types";
import { Plus, Trash2, Loader2, ChevronDown } from "lucide-react";
import ConfirmModal from "../components/ConfirmModal";
import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { formatLocalDate } from "../utils/dateUtils";

const Users = () => {
  const {
    users,
    isLoading,
    isError,
    deleteUser,
    isDeleting,
    rolesQuery,
    updateUserRole,
    isUpdatingRole,
  } = useUsers();
  const { user: currentUser } = useAuth();
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const activeUsers = useMemo(
    () => users.filter((u) => u.status === "active"),
    [users],
  );
  const invitedUsers = useMemo(
    () => users.filter((u) => u.status === "INVITED"),
    [users],
  );

  console.log(invitedUsers);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-t-2 border-primary"></div>
      </div>
    );
  }

  if (isError) {
    return (
      <div
        className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg relative"
        role="alert"
      >
        <strong className="font-bold">Error!</strong>
        <span className="block sm:inline">
          {" "}
          No se pudieron cargar los usuarios.
        </span>
      </div>
    );
  }

  const handleDeleteClick = (user: User) => {
    if (user.id === currentUser?.id) {
      toast.error("No puedes eliminar tu propia cuenta");
      return;
    }
    setUserToDelete(user);
  };

  const confirmDelete = async () => {
    if (!userToDelete) return;

    // Si el usuario es una invitación (INVITED), usamos el email como identificador para la ruta /users/:email
    // Si es un usuario activo, usamos el ID para la ruta /users/:id
    const identifier =
      userToDelete.status === "INVITED" ? userToDelete.email : userToDelete.id;

    if (!identifier) return;

    try {
      await deleteUser(identifier);
      toast.success(
        userToDelete.status === "INVITED"
          ? "Invitación eliminada correctamente"
          : "Usuario eliminado correctamente",
      );
      setUserToDelete(null);
    } catch (error) {
      console.error("Error al eliminar:", error);
      toast.error("Error al eliminar");
    }
  };

  const cancelDelete = () => {
    setUserToDelete(null);
  };

  const handleRoleChange = async (user: User, newRoleKey: string) => {
    if (!user.id) return;

    if (user.id === currentUser?.id) {
      toast.error("No puedes cambiar tu propio rol");
      return;
    }

    setUpdatingId(user.id);
    try {
      await updateUserRole({ id: user.id, roleKey: newRoleKey });
      toast.success(`Rol de ${user.displayName || user.email} actualizado`);
    } catch (error) {
      console.error("Error al actualizar rol:", error);
      toast.error("Error al actualizar el rol");
    } finally {
      setUpdatingId(null);
    }
  };

  const UserList = ({
    usersList,
    title,
    isInviteList = false,
  }: {
    usersList: User[];
    title: string;
    isInviteList?: boolean;
  }) => (
    <div className="mb-10">
      <h2 className="text-lg font-medium text-gray-700 mb-4 px-1">{title}</h2>
      <div className="bg-white shadow rounded-lg overflow-hidden border border-gray-100">
        {usersList.length === 0 ? (
          <div className="p-8 text-center text-gray-400 italic">
            No hay{" "}
            {isInviteList ? "invitaciones pendientes" : "usuarios activos"}
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {/* Encabezado de la tabla (solo visible en pantallas grandes) */}
            <div className="hidden xl:grid xl:grid-cols-12 bg-gray-50 px-6 py-3 rounded-t-lg">
              <div className="xl:col-span-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Nombre
              </div>
              <div className="xl:col-span-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Email
              </div>
              <div className="xl:col-span-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Rol
              </div>
              <div className="xl:col-span-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {isInviteList ? "Fecha de invitación" : "Fecha de registro"}
              </div>
              <div className="xl:col-span-1 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Acciones
              </div>
            </div>

            {/* Filas de usuarios */}
            {usersList.map((user, index) => (
              <div
                key={user.id || user.email}
                className={`p-4 xl:p-0 hover:bg-gray-50 transition-colors duration-150 ${
                  index === usersList.length - 1 ? "rounded-b-lg" : ""
                }`}
              >
                {/* Vista para pantallas grandes (similar a tabla) */}
                <div className="hidden xl:grid xl:grid-cols-12 xl:items-center xl:px-6 xl:py-4">
                  <div className="xl:col-span-4">
                    <div className="flex items-center">
                      {user.photoURL ? (
                        <div className="flex-shrink-0 h-10 w-10">
                          <img
                            className="h-10 w-10 rounded-full object-cover border border-gray-200"
                            src={user.photoURL || "/placeholder.svg"}
                            alt=""
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      ) : (
                        <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 text-lg font-medium border border-gray-200">
                          {user.email?.charAt(0).toUpperCase() || "U"}
                        </div>
                      )}
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">
                          {user.displayName || user.email}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="xl:col-span-3 text-sm text-gray-900">
                    {user.email}
                  </div>
                  <div className="xl:col-span-2 relative">
                    {updatingId === user.id ? (
                      <div className="flex items-center text-gray-400 text-xs py-2">
                        <Loader2 size={14} className="animate-spin mr-1" />
                        Actualizando...
                      </div>
                    ) : (
                      <div className="relative inline-block w-full max-w-[140px]">
                        <select
                          value={
                            user.roles?.[0]?.key ||
                            (user.role === "admin" ? "admin" : "user")
                          }
                          onChange={(e) =>
                            handleRoleChange(user, e.target.value)
                          }
                          disabled={
                            isUpdatingRole ||
                            user.id === currentUser?.id ||
                            isInviteList
                          }
                          className={`appearance-none block w-full pl-3 pr-8 py-1.5 text-xs font-semibold rounded-lg border focus:outline-none transition-all duration-200 ${
                            isInviteList
                              ? "bg-gray-100 text-gray-600 border-gray-200 cursor-default opacity-80"
                              : user.id === currentUser?.id
                                ? "bg-gray-50 text-gray-500 border-gray-200 cursor-not-allowed opacity-75"
                                : user.roles?.[0]?.key === "ADMIN" ||
                                    user.role === "admin"
                                  ? "bg-green-50 text-green-700 border-green-200 hover:border-green-300 cursor-pointer focus:ring-2 focus:ring-green-500/20"
                                  : "bg-blue-50 text-blue-700 border-blue-200 hover:border-blue-300 cursor-pointer focus:ring-2 focus:ring-blue-500/20"
                          }`}
                          style={{ backgroundImage: "none" }}
                        >
                          {rolesQuery.data.map((role: Role) => (
                            <option key={role.id} value={role.key}>
                              {role.name}
                            </option>
                          ))}
                          {rolesQuery.data.length === 0 && (
                            <>
                              <option value="ADMIN">Administrador</option>
                              <option value="USER">Usuario</option>
                            </>
                          )}
                        </select>
                        {!isInviteList && (
                          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-current opacity-40">
                            <ChevronDown size={14} />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="xl:col-span-2 text-sm text-gray-500">
                    {formatLocalDate(user.createdAt)}
                  </div>
                  <div className="xl:col-span-1 text-right">
                    <button
                      onClick={() => handleDeleteClick(user)}
                      disabled={user.id === currentUser?.id}
                      className={`p-2 rounded-md transition-all duration-200 ${
                        user.id === currentUser?.id
                          ? "text-gray-300 cursor-not-allowed"
                          : "text-red-500 hover:text-red-700 hover:bg-red-50 active:scale-95"
                      }`}
                      title={
                        user.id === currentUser?.id
                          ? "No puedes eliminarte a ti mismo"
                          : isInviteList
                            ? "Eliminar invitación"
                            : "Eliminar usuario"
                      }
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                {/* Vista para pantallas pequeñas y medianas (tarjetas) */}
                <div className="xl:hidden">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      {user.photoURL ? (
                        <img
                          className="h-10 w-10 rounded-full object-cover border border-gray-200"
                          src={user.photoURL || "/placeholder.svg"}
                          alt=""
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 text-lg font-medium border border-gray-200">
                          {user.email?.charAt(0).toUpperCase() || "U"}
                        </div>
                      )}
                      <div className="ml-3">
                        <div className="font-medium text-gray-900">
                          {user.displayName || user.email}
                        </div>
                        <div className="text-sm text-gray-500">
                          {user.email}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteClick(user)}
                      disabled={user.id === currentUser?.id}
                      className={`p-2 rounded-md transition-all duration-200 ${
                        user.id === currentUser?.id
                          ? "text-gray-300 cursor-not-allowed"
                          : "text-red-500 hover:text-red-700 hover:bg-red-50 active:scale-95"
                      }`}
                      title={
                        user.id === currentUser?.id
                          ? "No puedes eliminarte a ti mismo"
                          : isInviteList
                            ? "Eliminar invitación"
                            : "Eliminar usuario"
                      }
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    {updatingId === user.id ? (
                      <div className="flex items-center text-gray-400 text-xs py-2">
                        <Loader2 size={14} className="animate-spin mr-1" />
                        Actualizando...
                      </div>
                    ) : (
                      <div className="relative inline-block w-full max-w-[130px]">
                        <select
                          value={
                            user.roles?.[0]?.key ||
                            (user.role === "admin" ? "admin" : "user")
                          }
                          onChange={(e) =>
                            handleRoleChange(user, e.target.value)
                          }
                          disabled={
                            isUpdatingRole ||
                            user.id === currentUser?.id ||
                            isInviteList
                          }
                          className={`appearance-none block w-full pl-3 pr-8 py-1 text-xs font-semibold rounded-lg border focus:outline-none transition-all duration-200 ${
                            isInviteList
                              ? "bg-gray-100 text-gray-600 border-gray-200 cursor-default opacity-80"
                              : user.id === currentUser?.id
                                ? "bg-gray-50 text-gray-500 border-gray-200 cursor-not-allowed opacity-75"
                                : user.roles?.[0]?.key === "ADMIN" ||
                                    user.role === "admin"
                                  ? "bg-green-50 text-green-700 border-green-200 hover:border-green-300 focus:ring-2 focus:ring-green-500/20"
                                  : "bg-blue-50 text-blue-700 border-blue-200 hover:border-blue-300 focus:ring-2 focus:ring-blue-500/20"
                          }`}
                          style={{ backgroundImage: "none" }}
                        >
                          {rolesQuery.data.map((role: Role) => (
                            <option key={role.id} value={role.key}>
                              {role.name}
                            </option>
                          ))}
                          {rolesQuery.data.length === 0 && (
                            <>
                              <option value="ADMIN">Administrador</option>
                              <option value="USER">Usuario</option>
                            </>
                          )}
                        </select>
                        {!isInviteList && (
                          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-current opacity-40">
                            <ChevronDown size={14} />
                          </div>
                        )}
                      </div>
                    )}
                    <div className="text-xs text-gray-400 bg-gray-50 border border-gray-100 px-2 py-1 rounded-md ml-2">
                      {formatLocalDate(user.createdAt)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="w-full max-w-full mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
          Gestión de Usuarios
        </h1>
        <Link
          to="/users/new"
          className="btn btn-primary inline-flex items-center shadow-sm hover:shadow-md transition-all duration-200"
        >
          <Plus size={18} className="mr-1 md:mr-2" />
          <span className="hidden sm:inline">Nuevo Usuario</span>
          <span className="sm:hidden">Nuevo</span>
        </Link>
      </div>

      <UserList usersList={activeUsers} title="Usuarios Activos" />
      <UserList
        usersList={invitedUsers}
        title="Invitaciones Pendientes"
        isInviteList={true}
      />

      <ConfirmModal
        isOpen={!!userToDelete}
        onClose={cancelDelete}
        onConfirm={confirmDelete}
        title={
          userToDelete?.status === "INVITED"
            ? "Eliminar invitación"
            : "Eliminar usuario"
        }
        message={`¿Estás seguro de que deseas eliminar a ${userToDelete?.displayName || userToDelete?.email}? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        isDanger={true}
        isLoading={isDeleting}
      />
    </div>
  );
};

export default Users;
