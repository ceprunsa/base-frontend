"use client";

import { Outlet, useNavigate, useLocation } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import MobileHeader from "./components/MobileHeader";
import { Toaster } from "react-hot-toast";
import { useAuth } from "./hooks/useAuth";
import { useState, useEffect } from "react";

function App() {
  const { user, loading, initialized } = useAuth(); // Ahora usamos initialized
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [localLoading, setLocalLoading] = useState(true);

  // Efecto para manejar la redirección y el estado de carga local
  useEffect(() => {
    // Solo actuamos cuando la autenticación se ha inicializado
    if (initialized) {
      // Si el usuario no está autenticado y no estamos en la página de login, redirigir
      if (!user && !loading && location.pathname !== "/login") {
        navigate("/login", { replace: true });
      }

      // Manejar el estado de carga local para suavizar transiciones
      if (!loading) {
        const timer = setTimeout(() => {
          setLocalLoading(false);
        }, 150); // Reducimos el tiempo para que se sienta más rápido pero aún evite parpadeos

        return () => clearTimeout(timer);
      } else {
        setLocalLoading(true);
      }
    }
  }, [user, loading, initialized, navigate, location.pathname]);

  const handleOpenSidebar = () => {
    setSidebarOpen(true);
  };

  // Mostrar un spinner consistente y elegante durante la carga inicial o transiciones de auth
  if (
    !initialized ||
    (loading && !user) ||
    (localLoading && !user && location.pathname !== "/login")
  ) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-gray-50 font-outfit">
        <div className="flex flex-col items-center gap-6">
          <div className="h-16 w-16 animate-spin rounded-full border-4 border-[#1A2855]/10 border-t-[#1A2855]"></div>
          <div className="text-center">
            <p className="text-lg font-bold text-[#1A2855] animate-pulse">
              {initialized && loading && !user && location.pathname !== "/login"
                ? "Cerrando sesión..."
                : "Cargando sistema..."}
            </p>
            <p className="text-sm text-gray-400 mt-1">Ceprunsa Gestión</p>
          </div>
        </div>
      </div>
    );
  }

  // Si no hay usuario, mostrar el outlet para que el sistema de rutas maneje la redirección
  if (!user) {
    return (
      <div className="min-h-screen">
        <main className="container mx-auto px-4">
          <Outlet />
        </main>
        <Toaster position="top-right" />
      </div>
    );
  }

  // Si hay usuario, mostrar la interfaz completa con sidebar
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
      {/* Sidebar */}
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />

      {/* Main content */}
      <div className="flex-1 flex flex-col">
        {/* Mobile Header */}
        <MobileHeader
          onOpenSidebar={handleOpenSidebar}
          appName="Aplicación-base"
        />

        <main className="container mx-auto px-4 py-8 flex-1">
          <Outlet />
        </main>
      </div>

      <Toaster position="top-right" />
    </div>
  );
}

export default App;
