"use client"

import * as React from "react"
import ReactPlayer from "react-player"
import { cn } from "@/lib/utils"
import { formatTime } from "@/lib/utils"

interface VideoPlayerProps {
  url: string
  currentTime: number
  onTimeUpdate: (time: number) => void
  onDuration: (duration: number) => void
  onPlay: () => void
  onPause: () => void
  playbackRate?: number
  loop?: boolean
  muted?: boolean
}

const ReactPlayerAny = ReactPlayer as any

export function VideoPlayer({
  url,
  currentTime,
  onTimeUpdate,
  onDuration,
  onPlay,
  onPause,
  playbackRate = 1,
  loop = false,
  muted = false,
}: VideoPlayerProps) {
  const playerRef = React.useRef<any>(null)
  
  const handleProgress = React.useCallback((state: any) => {
    if (state.played > 0) {
      onTimeUpdate(state.played)
    }
    if (state.duration > 0) {
      onDuration(state.duration)
    }
  }, [onTimeUpdate, onDuration])
  
  const handlePlay = React.useCallback(() => onPlay(), [onPlay])
  const handlePause = React.useCallback(() => onPause(), [onPause])
  
  React.useEffect(() => {
    if (playerRef.current) {
      playerRef.current.seekTo(currentTime, 'seconds')
    }
  }, [currentTime])
  
  React.useEffect(() => {
    if (playerRef.current) {
      const internalPlayer = playerRef.current.getInternalPlayer()
      if (internalPlayer && 'playbackRate' in internalPlayer) {
        internalPlayer.playbackRate = playbackRate
      }
    }
  }, [playbackRate])
  
  const config = {
    youtube: {
      playerVars: {
        showinfo: 0,
        rel: 0,
        modestbranding: 1,
        controls: 0,
        disablekb: 1,
        fs: 0,
        iv_load_policy: 3,
      },
    },
  } as any
  
  return (
    <div className={cn("relative w-full aspect-video bg-black rounded-lg overflow-hidden")}>
      <ReactPlayerAny
        ref={playerRef}
        url={url}
        width="100%"
        height="100%"
        playing={true}
        loop={loop}
        muted={muted}
        playbackRate={playbackRate}
        config={config}
        onProgress={handleProgress}
        onPlay={handlePlay}
        onPause={handlePause}
        onError={(error: any) => console.error('Player error:', error)}
      />
      
      <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent">
        <div className="flex items-center justify-between text-white text-xs">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(0)}</span>
        </div>
      </div>
    </div>
  )
}