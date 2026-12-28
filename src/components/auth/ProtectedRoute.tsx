import { Navigate, useLocation, Outlet } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/hooks/auth/useAuth'

interface ProtectedRouteProps {
  children?: React.ReactNode
}

/**
 * Componente de ruta protegida.
 * Verifica la sesión activa (incluyendo la validación inicial contra el backend)
 * y redirige inmediatamente a /login si el token expiró o fue revocado.
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, isCheckingSession } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (isCheckingSession) {
    return (
      <div
        className="flex min-h-screen items-center justify-center bg-background text-muted-foreground"
        role="status"
        aria-label="Verificando sesión"
      >
        <div className="flex items-center gap-2 text-sm">
          <Loader2 className="size-4 animate-spin text-primary" />
          <span>Verificando sesión…</span>
        </div>
      </div>
    )
  }

  return children ? <>{children}</> : <Outlet />
}
