import * as React from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { AuthContext, type AuthContextValue } from './auth-types'
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from '@/api/client'
import { useLoginMutation } from '@/hooks/auth/useLoginMutation'
import { useLogoutMutation } from '@/hooks/auth/useLogoutMutation'
import { getSessionQueryKey, useSessionValidation } from '@/hooks/auth/useSessionValidation'
import { isJwtExpired } from '@/lib/jwt'
import type { User, LoginCredentials, SessionStatusResponse } from '@/types/auth'

interface AuthProviderProps {
  children: React.ReactNode
}

function readInitialToken(): string | null {
  try {
    const stored = localStorage.getItem(AUTH_TOKEN_KEY)
    if (!stored || isJwtExpired(stored)) {
      localStorage.removeItem(AUTH_TOKEN_KEY)
      localStorage.removeItem(AUTH_USER_KEY)
      return null
    }
    return stored
  } catch {
    return null
  }
}

export function AuthProvider({ children }: AuthProviderProps) {
  const queryClient = useQueryClient()
  const [token, setToken] = React.useState<string | null>(readInitialToken)

  const [user, setUser] = React.useState<User | null>(() => {
    try {
      const currentToken = localStorage.getItem(AUTH_TOKEN_KEY)
      if (!currentToken || isJwtExpired(currentToken)) {
        return null
      }
      const stored = localStorage.getItem(AUTH_USER_KEY)
      return stored ? (JSON.parse(stored) as User) : null
    } catch {
      return null
    }
  })

  const loginMutation = useLoginMutation()
  const logoutMutation = useLogoutMutation()

  const clearAuth = React.useCallback(() => {
    setToken(null)
    setUser(null)
    queryClient.clear()
    try {
      localStorage.removeItem(AUTH_TOKEN_KEY)
      localStorage.removeItem(AUTH_USER_KEY)
    } catch {
      // LocalStorage access fallback
    }
  }, [queryClient])

  const syncUser = React.useCallback((syncedUser: User) => {
    setUser((prev) => {
      if (
        prev &&
        prev.id === syncedUser.id &&
        prev.username === syncedUser.username &&
        prev.email === syncedUser.email &&
        prev.firstName === syncedUser.firstName &&
        prev.lastName === syncedUser.lastName &&
        prev.enabled === syncedUser.enabled
      ) {
        return prev
      }
      try {
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(syncedUser))
      } catch {
        // LocalStorage access fallback
      }
      return syncedUser
    })
  }, [])

  const { isCheckingInitialSession } = useSessionValidation({
    token,
    onInvalidSession: clearAuth,
    onUserSynced: syncUser,
  })

  const login = React.useCallback(
    async (credentials: LoginCredentials) => {
      const data = await loginMutation.mutateAsync(credentials)
      queryClient.clear()

      const sessionSnapshot: SessionStatusResponse = {
        active: true,
        jti: data.jti,
        expiresAt: data.expiresAt,
        user: data.user,
      }
      queryClient.setQueryData(getSessionQueryKey(data.accessToken), sessionSnapshot)

      setToken(data.accessToken)
      setUser(data.user)
      try {
        localStorage.setItem(AUTH_TOKEN_KEY, data.accessToken)
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(data.user))
      } catch {
        // LocalStorage access fallback
      }
    },
    [loginMutation, queryClient]
  )

  const logout = React.useCallback(async () => {
    try {
      await logoutMutation.mutateAsync()
    } catch {
      // Procedemos a limpiar localmente aunque el servidor responda error
    } finally {
      clearAuth()
    }
  }, [logoutMutation, clearAuth])

  React.useEffect(() => {
    const onUnauthorized = () => {
      clearAuth()
    }
    window.addEventListener('facturitas:unauthorized', onUnauthorized)
    return () => {
      window.removeEventListener('facturitas:unauthorized', onUnauthorized)
    }
  }, [clearAuth])

  const isAuthenticated = Boolean(token)
  const isLoading = loginMutation.isPending || logoutMutation.isPending

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated,
      isLoading,
      isCheckingSession: isCheckingInitialSession,
      login,
      logout,
    }),
    [user, token, isAuthenticated, isLoading, isCheckingInitialSession, login, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
