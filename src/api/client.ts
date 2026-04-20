const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

/**
 * Error tipado de API con el statusCode del backend.
 * El backend devuelve: { message, error, statusCode }
 */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly errorCode?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }

  get isUnauthorized() {
    return this.status === 401;
  }

  get isForbidden() {
    return this.status === 403;
  }

  get isNotFound() {
    return this.status === 404;
  }

  get isServerError() {
    return this.status >= 500;
  }
}

export const apiClient = async (
  endpoint: string,
  options: RequestInit = {},
) => {
  const url = `${BASE_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  const defaultOptions: RequestInit = {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    credentials: "include", // Importante para enviar cookies de sesión
  };

  const response = await fetch(url, defaultOptions);

  if (!response.ok) {
    // Parsear la estructura del backend: { message, error, statusCode }
    let message = `Error ${response.status}: ${response.statusText}`;
    let errorCode: string | undefined;
    let statusCode = response.status;

    try {
      const errorData = await response.json();
      // El backend devuelve statusCode, message y error
      message = errorData.message || message;
      errorCode = errorData.error;
      statusCode = errorData.statusCode ?? response.status;
    } catch {
      // Si no se puede parsear el JSON, usamos los valores por defecto
    }

    throw new ApiError(statusCode, message, errorCode);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
};
