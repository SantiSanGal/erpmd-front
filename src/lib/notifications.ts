import axios from 'axios'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/api/client'

const DEFAULT_TOAST_DURATION_MS = 4000

function extractHttpStatus(error: unknown): number | null {
  if (axios.isAxiosError(error)) {
    return error.response?.status ?? null
  }
  if (error instanceof Error && 'cause' in error) {
    const cause = (error as { cause?: unknown }).cause
    if (axios.isAxiosError(cause)) {
      return cause.response?.status ?? null
    }
  }
  return null
}

function isServerOrNetworkError(error: unknown): boolean {
  const status = extractHttpStatus(error)
  // Sin status HTTP (error de red / timeout / servidor caído) o 5xx -> error del servidor
  if (status === null) {
    if (axios.isAxiosError(error)) {
      return !error.response
    }
    if (error instanceof Error && 'cause' in error) {
      const cause = (error as { cause?: unknown }).cause
      if (axios.isAxiosError(cause)) {
        return !cause.response
      }
    }
    return false
  }
  return status >= 500
}

/**
 * Notificación de éxito: desaparece automáticamente sin botón de cierre obligatorio.
 */
export function notifySuccess(message: string, description?: string) {
  toast.success(message, {
    description,
    duration: DEFAULT_TOAST_DURATION_MS,
    closeButton: false,
  })
}

/**
 * Notificación de error de usuario (validación, tipado, 400, 404, 422):
 * desaparece automáticamente con la misma duración que los éxitos.
 */
export function notifyUserError(message: string, description?: string) {
  toast.error(message, {
    description,
    duration: DEFAULT_TOAST_DURATION_MS,
    closeButton: false,
  })
}

/**
 * Notificación de error del servidor (5xx o error de conexión):
 * permanece visible con botón explícito de cierre.
 */
export function notifyServerError(message: string, description?: string) {
  toast.error(message, {
    description,
    duration: Infinity,
    closeButton: true,
  })
}

/**
 * Clasifica automáticamente un error de API:
 * - Errores 4xx (tipado, validación, 404, etc.): auto-cierre (misma duración que éxitos).
 * - Errores 5xx o de red del servidor: persistente con botón de cierre.
 */
export function notifyApiError(error: unknown, fallbackMessage = 'Ocurrió un error inesperado.') {
  const message =
    error instanceof Error && error.message
      ? error.message
      : getApiErrorMessage(error, fallbackMessage)

  if (isServerOrNetworkError(error)) {
    notifyServerError(message)
  } else {
    notifyUserError(message)
  }
}
