"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { formatTime } from "@/lib/utils"
import { Slider } from "@/components/ui/slider"

interface ViralMoment {
  start: number
  end: number
  score: number
  label: string
}

interface TimelineProps {
  duration: number
  currentTime: number
  clipStart: number
  clipEnd: number
  viralMoments: ViralMoment[]
  onClipStartChange: (time: number) => void
  onClipEndChange: (time: number) => void
  onSeek: (time: number) => void
  onPlayPause: () => void
  isPlaying: boolean
}

export function Timeline({
  duration,
  currentTime,
  clipStart,
  clipEnd,
  viralMoments,
  onClipStartChange,
  onClipEndChange,
  onSeek,
  onPlayPause,
  isPlaying,
}: TimelineProps) {
  const [hoverTime, setHoverTime] = React.useState<number | null>(null)
  const containerRef = React.useRef<HTMLDivElement>(null)
  
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const time = (x / rect.width) * duration
    setHoverTime(Math.max(0, Math.min(duration, time)))
  }
  
  const handleMouseLeave = () => {
    setHoverTime(null)
  }
  
  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const time = (x / rect.width) * duration
    onSeek(Math.max(0, Math.min(duration, time)))
  }
  
  const getPosition = (time: number) => `${(time / duration) * 100}%`
  const getWidth = (start: number, end: number) => `${((end - start) / duration) * 100}%`
  
  return (
    <div className="w-full" ref={containerRef} onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave} onClick={handleClick}>
      <div className="relative h-20 bg-muted rounded-lg overflow-hidden border">
        {/* Viral moments overlay */}
        <div className="absolute inset-0 pointer-events-none">
          {viralMoments.map((moment, index) => (
            <div
              key={index}
              className="absolute top-0 h-full bg-primary/20 border-l-2 border-primary"
              style={{
                left: getPosition(moment.start),
                width: getWidth(moment.start, moment.end),
              }}
              title={`${moment.label} (${moment.score}%)`}
            >
              <div className="absolute top-1 left-1 text-xs text-primary font-medium whitespace-nowrap">
                {moment.label}
              </div>
            </div>
          ))}
        </div>
        
        {/* Clip selection range */}
        <div
          className="absolute top-0 h-full bg-primary/30 border-y-2 border-primary pointer-events-none"
          style={{
            left: getPosition(clipStart),
            width: getWidth(clipStart, clipEnd),
          }}
        />
        
        {/* Current time indicator */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-red-500 pointer-events-none"
          style={{ left: getPosition(currentTime) }}
        >
          <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-2 h-2 bg-red-500 rounded-full" />
        </div>
        
        {/* Hover time indicator */}
        {hoverTime !== null && (
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-white/50 pointer-events-none"
            style={{ left: getPosition(hoverTime) }}
          >
            <div className="absolute -top-6 left-1/2 -translate-x-1/2 px-2 py-1 bg-black text-white text-xs rounded whitespace-nowrap">
              {formatTime(hoverTime)}
            </div>
          </div>
        )}
        
        {/* Start handle */}
        <div
          className="absolute top-0 bottom-0 w-4 cursor-ew-resize touch-none select-none"
          style={{ left: `calc(${getPosition(clipStart)} - 2px)` }}
          onMouseDown={(e) => {
            e.stopPropagation()
            e.preventDefault()
            const handleDrag = (moveEvent: MouseEvent) => {
              if (!containerRef.current) return
              const rect = containerRef.current.getBoundingClientRect()
              const x = moveEvent.clientX - rect.left
              const time = Math.max(0, Math.min(clipEnd - 1, (x / rect.width) * duration))
              onClipStartChange(time)
            }
            const handleUp = () => {
              window.removeEventListener('mousemove', handleDrag)
              window.removeEventListener('mouseup', handleUp)
            }
            window.addEventListener('mousemove', handleDrag)
            window.addEventListener('mouseup', handleUp)
          }}
        >
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-full bg-primary border-2 border-white rounded" />
        </div>
        
        {/* End handle */}
        <div
          className="absolute top-0 bottom-0 w-4 cursor-ew-resize touch-none select-none"
          style={{ left: `calc(${getPosition(clipEnd)} - 2px)` }}
          onMouseDown={(e) => {
            e.stopPropagation()
            e.preventDefault()
            const handleDrag = (moveEvent: MouseEvent) => {
              if (!containerRef.current) return
              const rect = containerRef.current.getBoundingClientRect()
              const x = moveEvent.clientX - rect.left
              const time = Math.min(duration, Math.max(clipStart + 1, (x / rect.width) * duration))
              onClipEndChange(time)
            }
            const handleUp = () => {
              window.removeEventListener('mousemove', handleDrag)
              window.removeEventListener('mouseup', handleUp)
            }
            window.addEventListener('mousemove', handleDrag)
            window.addEventListener('mouseup', handleUp)
          }}
        >
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-full bg-primary border-2 border-white rounded" />
        </div>
      </div>
      
      {/* Time labels */}
      <div className="flex justify-between text-xs text-muted-foreground mt-1 px-1">
        <span>0:00</span>
        <span>{formatTime(duration / 2)}</span>
        <span>{formatTime(duration)}</span>
      </div>
      
      {/* Clip duration display */}
      <div className="flex items-center justify-between mt-2">
        <div className="text-sm">
          <span className="font-medium">Clip: </span>
          {formatTime(clipStart)} - {formatTime(clipEnd)} ({formatTime(clipEnd - clipStart)})
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => onClipStartChange(Math.max(0, clipStart - 5))}
            className="text-sm px-2 py-1 bg-secondary rounded hover:bg-secondary/80"
            disabled={clipStart <= 0}
          >
            -5s
          </button>
          <button
            onClick={() => onClipEndChange(Math.min(duration, clipEnd + 5))}
            className="text-sm px-2 py-1 bg-secondary rounded hover:bg-secondary/80"
            disabled={clipEnd >= duration}
          >
            +5s
          </button>
        </div>
      </div>
      
      {/* Preset duration buttons */}
      <div className="flex gap-2 mt-2">
        {[15, 30, 45, 60].map((seconds) => (
          <button
            key={seconds}
            onClick={() => {
              const newEnd = Math.min(duration, clipStart + seconds)
              onClipEndChange(newEnd)
            }}
            className={`text-xs px-3 py-1 rounded ${
              clipEnd - clipStart === seconds
                ? 'bg-primary text-primary-foreground'
                : 'bg-secondary hover:bg-secondary/80'
            }`}
            disabled={clipStart + seconds > duration}
          >
            {seconds}s
          </button>
        ))}
      </div>
    </div>
  )
}