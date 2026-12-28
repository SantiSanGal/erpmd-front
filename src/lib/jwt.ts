interface JwtPayload {
  exp?: number
  sub?: string
}

/**
 * Verifica localmente si el JWT está mal formado o su claim `exp` ya venció.
 * Sirve únicamente como verificación rápida inicial; la validación definitiva
 * (firma, revocación y estado del usuario) siempre se consulta contra el backend.
 */
export function isJwtExpired(token: string | null | undefined, clockSkewSeconds = 5): boolean {
  if (!token) return true

  const parts = token.split('.')
  if (parts.length !== 3) return true

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const decoded = atob(padded)
    const payload = JSON.parse(decoded) as JwtPayload

    if (typeof payload.exp !== 'number') {
      return false
    }

    return payload.exp * 1000 <= Date.now() + clockSkewSeconds * 1000
  } catch {
    return true
  }
}
