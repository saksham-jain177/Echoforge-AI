//block1 - Animated canvas delivering soft ambient visuals
import { useEffect, useRef } from 'react'

const AmbientCanvas = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return

    let animationFrame: number

    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }

    const draw = () => {
      if (!context) return
      if (canvas.width === 0 || canvas.height === 0) {
        animationFrame = requestAnimationFrame(draw)
        return
      }
      context.clearRect(0, 0, canvas.width, canvas.height)
      const gradient = context.createRadialGradient(
        canvas.width / 2,
        canvas.height / 2,
        0,
        canvas.width / 2,
        canvas.height / 2,
        canvas.width,
      )
      gradient.addColorStop(0, 'rgba(125, 249, 255, 0.2)')
      gradient.addColorStop(1, 'rgba(5, 7, 13, 0)')
      context.fillStyle = gradient
      context.fillRect(0, 0, canvas.width, canvas.height)

      const now = Date.now() / 800
      for (let i = 0; i < 40; i += 1) {
        const radius = (canvas.width / 40) * i
        const dynamicRadius = Math.max(1, radius + Math.sin(now + i) * 5)
        context.strokeStyle = `rgba(125, 249, 255, ${0.05 + (i % 5) * 0.015})`
        context.lineWidth = 0.5
        context.beginPath()
        context.arc(canvas.width / 2, canvas.height / 2, dynamicRadius, 0, Math.PI * 2)
        context.stroke()
      }

      animationFrame = requestAnimationFrame(draw)
    }

    resize()
    window.addEventListener('resize', resize)
    draw()

    return () => {
      window.removeEventListener('resize', resize)
      cancelAnimationFrame(animationFrame)
    }
  }, [])

  return <canvas aria-hidden="true" ref={canvasRef} className="ambient-canvas" />
}

export default AmbientCanvas
