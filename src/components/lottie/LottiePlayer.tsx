import { useEffect, useRef } from 'react'
import lottie, { type AnimationItem } from 'lottie-web/build/player/lottie_light'

interface LottiePlayerProps {
  animationData: object
  loop?: boolean
  autoplay?: boolean
  className?: string
  speed?: number
}

export function LottiePlayer({
  animationData,
  loop = true,
  autoplay = true,
  className,
  speed = 1,
}: LottiePlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const animRef = useRef<AnimationItem | null>(null)

  useEffect(() => {
    if (!containerRef.current) return

    animRef.current = lottie.loadAnimation({
      container: containerRef.current,
      renderer: 'svg',
      loop,
      autoplay,
      animationData,
    })

    if (speed !== 1) {
      animRef.current.setSpeed(speed)
    }

    return () => {
      animRef.current?.destroy()
      animRef.current = null
    }
  }, [animationData, loop, autoplay, speed])

  return <div ref={containerRef} className={className} />
}
