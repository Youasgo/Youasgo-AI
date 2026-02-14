import { createFileRoute, Link } from '@tanstack/react-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

type Obstacle = {
  id: number
  x: number
  y: number
  size: number
  speed: number
}

const LANE_COUNT = 3
const PLAYER_SIZE = 48
const OBSTACLE_BASE_SIZE = 46
const GAME_WIDTH = 360
const GAME_HEIGHT = 560

function GamePage() {
  const [playerLane, setPlayerLane] = useState(1)
  const [obstacles, setObstacles] = useState<Obstacle[]>([])
  const [score, setScore] = useState(0)
  const [bestScore, setBestScore] = useState(0)
  const [isRunning, setIsRunning] = useState(false)
  const [isGameOver, setIsGameOver] = useState(false)

  const obstacleIdRef = useRef(0)
  const tickRef = useRef<number | null>(null)
  const spawnCounterRef = useRef(0)

  const laneWidth = useMemo(() => GAME_WIDTH / LANE_COUNT, [])

  const resetGame = useCallback(() => {
    setPlayerLane(1)
    setObstacles([])
    setScore(0)
    setIsGameOver(false)
    spawnCounterRef.current = 0
  }, [])

  const startGame = useCallback(() => {
    resetGame()
    setIsRunning(true)
  }, [resetGame])

  const stopGame = useCallback(() => {
    setIsRunning(false)
  }, [])

  const moveLeft = useCallback(() => {
    setPlayerLane((lane) => Math.max(0, lane - 1))
  }, [])

  const moveRight = useCallback(() => {
    setPlayerLane((lane) => Math.min(LANE_COUNT - 1, lane + 1))
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isRunning) return
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        moveLeft()
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        moveRight()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isRunning, moveLeft, moveRight])

  useEffect(() => {
    if (!isRunning) return

    const update = () => {
      spawnCounterRef.current += 1

      setObstacles((previous) => {
        const next = previous
          .map((obstacle) => ({
            ...obstacle,
            y: obstacle.y + obstacle.speed,
          }))
          .filter((obstacle) => obstacle.y < GAME_HEIGHT + 70)

        if (spawnCounterRef.current > 30) {
          spawnCounterRef.current = 0
          const lane = Math.floor(Math.random() * LANE_COUNT)
          obstacleIdRef.current += 1

          next.push({
            id: obstacleIdRef.current,
            x: lane * laneWidth + laneWidth / 2,
            y: -60,
            size: OBSTACLE_BASE_SIZE + Math.random() * 14,
            speed: 4 + Math.random() * 2,
          })
        }

        return next
      })

      setScore((previous) => previous + 1)

      tickRef.current = window.requestAnimationFrame(update)
    }

    tickRef.current = window.requestAnimationFrame(update)

    return () => {
      if (tickRef.current) {
        window.cancelAnimationFrame(tickRef.current)
      }
    }
  }, [isRunning, laneWidth])

  useEffect(() => {
    if (!isRunning) return

    const playerX = playerLane * laneWidth + laneWidth / 2
    const playerY = GAME_HEIGHT - 72

    const hasCollision = obstacles.some((obstacle) => {
      const distanceX = Math.abs(obstacle.x - playerX)
      const distanceY = Math.abs(obstacle.y - playerY)
      const hitbox = (PLAYER_SIZE + obstacle.size) / 2 - 6
      return distanceX < hitbox && distanceY < hitbox
    })

    if (hasCollision) {
      setIsGameOver(true)
      stopGame()
      setBestScore((previous) => Math.max(previous, score))
    }
  }, [isRunning, laneWidth, obstacles, playerLane, score, stopGame])

  return (
    <main className="min-h-screen px-4 py-8 text-white bg-gray-950">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold">Meteor Rush</h1>
          <Link to="/" className="underline hover:text-orange-400">
            ← Retour au chat
          </Link>
        </div>

        <p className="mb-6 text-gray-300">
          Évite les météores avec les flèches gauche/droite. Sur mobile, utilise les boutons.
        </p>

        <div className="grid gap-6 md:grid-cols-[auto_1fr]">
          <section
            className="relative overflow-hidden border-2 border-orange-500 rounded-xl bg-gradient-to-b from-slate-900 to-black"
            style={{ width: GAME_WIDTH, height: GAME_HEIGHT }}
          >
            <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_50%_10%,#fb923c_0%,transparent_35%)]" />

            {[0, 1].map((line) => (
              <div
                key={line}
                className="absolute top-0 bottom-0 w-1 border-r border-dashed border-gray-500/40"
                style={{ left: (line + 1) * laneWidth }}
              />
            ))}

            {obstacles.map((obstacle) => (
              <div
                key={obstacle.id}
                className="absolute rounded-full bg-orange-500 shadow-[0_0_20px_rgba(249,115,22,0.9)]"
                style={{
                  width: obstacle.size,
                  height: obstacle.size,
                  left: obstacle.x - obstacle.size / 2,
                  top: obstacle.y - obstacle.size / 2,
                }}
              />
            ))}

            <div
              className="absolute bg-cyan-400 rounded-md shadow-[0_0_20px_rgba(34,211,238,0.95)]"
              style={{
                width: PLAYER_SIZE,
                height: PLAYER_SIZE,
                left: playerLane * laneWidth + laneWidth / 2 - PLAYER_SIZE / 2,
                top: GAME_HEIGHT - 72,
              }}
            />

            {!isRunning && !isGameOver && (
              <div className="absolute inset-0 flex items-center justify-center text-lg font-semibold bg-black/40">
                Appuie sur Démarrer
              </div>
            )}

            {isGameOver && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70">
                <p className="text-2xl font-bold text-orange-400">Perdu !</p>
                <p>Score: {score}</p>
                <button
                  onClick={startGame}
                  className="px-4 py-2 font-semibold bg-orange-500 rounded hover:bg-orange-400"
                >
                  Rejouer
                </button>
              </div>
            )}
          </section>

          <aside className="space-y-4">
            <div className="p-4 border border-gray-700 rounded-lg bg-gray-900/60">
              <p className="text-gray-300">Score</p>
              <p className="text-3xl font-bold text-orange-400">{score}</p>
            </div>
            <div className="p-4 border border-gray-700 rounded-lg bg-gray-900/60">
              <p className="text-gray-300">Meilleur score</p>
              <p className="text-3xl font-bold text-cyan-400">{bestScore}</p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={startGame}
                className="px-4 py-2 font-semibold bg-orange-500 rounded hover:bg-orange-400"
              >
                Démarrer
              </button>
              <button
                onClick={resetGame}
                className="px-4 py-2 font-semibold bg-gray-700 rounded hover:bg-gray-600"
              >
                Réinitialiser
              </button>
            </div>

            <div className="flex gap-3 md:hidden">
              <button
                onClick={moveLeft}
                className="px-4 py-2 font-semibold bg-cyan-700 rounded hover:bg-cyan-600"
              >
                ← Gauche
              </button>
              <button
                onClick={moveRight}
                className="px-4 py-2 font-semibold bg-cyan-700 rounded hover:bg-cyan-600"
              >
                Droite →
              </button>
            </div>
          </aside>
        </div>
      </div>
    </main>
  )
}

export const Route = createFileRoute('/jeu')({
  component: GamePage,
})
