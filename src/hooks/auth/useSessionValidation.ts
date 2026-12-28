import { useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { getSessionStatusRequest } from '@/api/auth/auth.api'
import { isJwtExpired } from '@/lib/jwt'
import type { SessionStatusResponse, User } from '@/types/auth'

const FOCUS_THROTTLE_MS = 1000

export function getSessionQueryKey(token: string | null) {
  return ['auth', 'session', token] as const
}

interface UseSessionValidationOptions {
  token: string | null
  onInvalidSession: () => void
  onUserSynced: (user: User) => void
}

/**
 * Hook TanStack Query que verifica el estado real de la sesión contra `GET /api/v1/auth/session`
 * al abrir la aplicación/PWA, al volver a enfocar la pestaña (`focus`), al regresar al frente
 * (`visibilitychange`) y al reanudar desde caché del navegador (`pageshow`).
 */
export function useSessionValidation({
  token,
  onInvalidSession,
  onUserSynced,
}: UseSessionValidationOptions) {
  const lastCheckAtRef = useRef<number>(0)

  const sessionQuery = useQuery<SessionStatusResponse, Error>({
    queryKey: getSessionQueryKey(token),
    queryFn: getSessionStatusRequest,
    enabled: Boolean(token),
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
    refetchOnReconnect: 'always',
  })

  const { data, error, isPending, refetch } = sessionQuery

  // Sincronizar respuesta del backend: si la sesión no está activa, cerrar sesión de inmediato
  useEffect(() => {
    if (!token || !data) return
    if (!data.active) {
      onInvalidSession()
      return
    }
    if (data.user) {
      onUserSynced(data.user)
    }
  }, [token, data, onInvalidSession, onUserSynced])

  // Respaldo ante respuestas 401 además del interceptor global
  useEffect(() => {
    if (!token || !error) return
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      onInvalidSession()
    }
  }, [token, error, onInvalidSession])

  // Revalidar automáticamente al volver a enfocar la pestaña o reabrir la PWA
  useEffect(() => {
    if (!token) return

    const triggerValidation = () => {
      if (isJwtExpired(token)) {
        onInvalidSession()
        return
      }

      const now = Date.now()
      if (now - lastCheckAtRef.current < FOCUS_THROTTLE_MS) {
        return
      }
      lastCheckAtRef.current = now
      void refetch()
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        triggerValidation()
      }
    }

    const handleWindowFocus = () => {
      triggerValidation()
    }

    const handlePageShow = () => {
      triggerValidation()
    }

    window.addEventListener('focus', handleWindowFocus)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('pageshow', handlePageShow)

    return () => {
      window.removeEventListener('focus', handleWindowFocus)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('pageshow', handlePageShow)
    }
  }, [token, refetch, onInvalidSession])

  return {
    isCheckingInitialSession: Boolean(token) && isPending,
  }
}
