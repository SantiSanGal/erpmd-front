import { useEffect, useState } from 'react'
import { LottiePlayer } from '@/components/lottie/LottiePlayer'
import loaderAnimation from '@/assets/lottie/facturitas-loader.json'

interface PwaSplashScreenProps {
  onFinish?: () => void
  minDurationMs?: number
}

export function PwaSplashScreen({
  onFinish,
  minDurationMs = 1800,
}: PwaSplashScreenProps) {
  const [isVisible, setIsVisible] = useState(true)
  const [isFadingOut, setIsFadingOut] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsFadingOut(true)
      const removeTimer = setTimeout(() => {
        setIsVisible(false)
        onFinish?.()
      }, 400)
      return () => clearTimeout(removeTimer)
    }, minDurationMs)

    return () => clearTimeout(timer)
  }, [minDurationMs, onFinish])

  if (!isVisible) return null

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-background text-foreground transition-opacity duration-400 select-none ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
      aria-label="Cargando Facturitas"
      role="status"
    >
      <div className="relative flex flex-col items-center max-w-xs px-6 text-center animate-in fade-in-50 zoom-in-95 duration-300">
        {/* Animación Lottie de Facturitas con escáner y guiño */}
        <div className="size-48 sm:size-56 relative flex items-center justify-center">
          <LottiePlayer
            animationData={loaderAnimation}
            className="size-full"
            loop
            autoplay
          />
        </div>

        {/* Nombre y descripción de la PWA */}
        <div className="mt-2 space-y-1">
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Facturitas
          </h1>
          <p className="text-xs text-muted-foreground font-medium">
            Procesamiento Inteligente de Comprobantes
          </p>
        </div>

        {/* Indicador de progreso de puntos */}
        <div className="mt-5 flex items-center gap-1.5" aria-hidden="true">
          <span className="size-1.5 rounded-full bg-primary/70 animate-bounce [animation-delay:-0.3s]" />
          <span className="size-1.5 rounded-full bg-primary/70 animate-bounce [animation-delay:-0.15s]" />
          <span className="size-1.5 rounded-full bg-primary/70 animate-bounce" />
        </div>
      </div>
    </div>
  )
}
