import { useEffect } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { authStorage } from "@/api/authStorage";
import { registerLoginRedirect } from "@/api/session";

export default function PrivateRoute() {
  const location = useLocation();
  const navigate = useNavigate();
  const token = authStorage.getToken();

  // Permite que o tratamento de sessão expirada (fora do React) use o roteador.
  useEffect(
    () => registerLoginRedirect((path) => navigate(path, { replace: true })),
    [navigate],
  );

  if (!token) {
    const isAdminRoute = location.pathname.startsWith("/admin");

    return (
      <Navigate to={isAdminRoute ? "/admin/sign-in" : "/sign-in"} replace />
    );
  }

  return <Outlet />;
}
