"use client"

import * as React from "react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { 
  VideoPlayer 
} from "@/components/VideoPlayer"
import { Timeline } from "@/components/Timeline"
import { useStore } from "@/store"
import { api } from "@/services/api"
import { formatTime, getYouTubeThumbnail } from "@/lib/utils"
import { 
  Play, Pause, SkipBack, SkipForward, 
  Scissors, Download, Share2, 
  Loader2, AlertTriangle, CheckCircle,
  Volume2, VolumeX, Maximize2, Minimize2,
  Layout, Type, Image, Music,
  X, Home, ArrowLeft, RotateCcw
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function Editor() {
  const navigate = useNavigate()
  const { 
    currentVideo, 
    viralMoments, 
    analysisJob,
    setCurrentVideo,
    setViralMoments,
    setAnalysisJob,
    updateAnalysisJobProgress,
    addClip,
    setSelectedClip,
  } = useStore()
  const { toast } = useToast()
  
  const [isPlaying, setIsPlaying] = React.useState(false)
  const [currentTime, setCurrentTime] = React.useState(0)
  const [duration, setDuration] = React.useState(0)
  const [clipStart, setClipStart] = React.useState(0)
  const [clipEnd, setClipEnd] = React.useState(30)
  const [playbackRate, setPlaybackRate] = React.useState(1)
  const [muted, setMuted] = React.useState(false)
  const [isCreating, setIsCreating] = React.useState(false)
  const [showSettings, setShowSettings] = React.useState(false)
  const [settings, setSettings] = React.useState({
    aspectRatio: '9:16' as const,
    quality: '1080p' as const,
    captions: true,
    watermark: '',
  })
  const [isCancelling, setIsCancelling] = React.useState(false)
  
  // Initialize clip times from first viral moment
  React.useEffect(() => {
    if (viralMoments.length > 0 && clipStart === 0 && clipEnd === 30) {
      const firstMoment = viralMoments[0]
      setClipStart(firstMoment.start)
      setClipEnd(Math.min(firstMoment.end, firstMoment.start + 60))
    }
  }, [viralMoments])
  
  // Poll analysis job if in progress
  React.useEffect(() => {
    if (analysisJob?.status === 'PROCESSING') {
      const poll = async () => {
        try {
          const response = await api.getAnalysisJob(analysisJob.id)
          if (response.success && response.data) {
            const job = response.data
            updateAnalysisJobProgress(job.progress, job.output)
            if (job.status === 'COMPLETED' && job.output) {
              setCurrentVideo(job.output.videoInfo)
              setViralMoments(job.output.moments)
              setAnalysisJob(null)
            } else if (job.status === 'FAILED') {
              setAnalysisJob({ ...job, status: 'FAILED' })
              toast({ title: "Analysis Failed", description: job.errorMessage, variant: "destructive" })
            }
          }
        } catch (error) {
          console.error('Polling error:', error)
        }
      }
      const interval = setInterval(poll, 2000)
      return () => clearInterval(interval)
    }
  }, [analysisJob])
  
  const handleCancelAnalysis = async () => {
    if (!analysisJob) return
    setIsCancelling(true)
    try {
      // Call backend to cancel job (if endpoint exists)
      // For now, just clear the job locally
      setAnalysisJob(null)
      setCurrentVideo(null)
      setViralMoments([])
      toast({ title: "Analysis Cancelled", description: "Video analysis has been stopped." })
    } catch (error) {
      toast({ title: "Error", description: "Failed to cancel analysis", variant: "destructive" })
    } finally {
      setIsCancelling(false)
    }
  }
  
  const handleGoHome = () => {
    // Clear any stale state
    setCurrentVideo(null)
    setViralMoments([])
    setAnalysisJob(null)
    navigate('/')
  }
  
  // Show different states based on what we have
  const isAnalyzing = analysisJob?.status === 'PROCESSING' || analysisJob?.status === 'PENDING'
  const analysisFailed = analysisJob?.status === 'FAILED'
  const hasVideo = !!currentVideo
  
  // No video loaded and not analyzing - show welcome screen
  if (!hasVideo && !isAnalyzing) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            {analysisFailed && (
              <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                <AlertTriangle className="h-8 w-8 text-destructive mx-auto mb-2" />
                <h3 className="font-semibold text-destructive mb-1">Analysis Failed</h3>
                <p className="text-sm text-muted-foreground mb-4">{analysisJob?.errorMessage || 'Unknown error occurred'}</p>
                <Button variant="outline" onClick={handleGoHome} className="w-full">
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Try Again
                </Button>
              </div>
            )}
            <Type className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">No Video Loaded</h2>
            <p className="text-muted-foreground mb-6">Analyze a YouTube video to start clipping viral moments.</p>
            <Button onClick={handleGoHome} className="w-full" size="lg">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Go to Home Page
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }
  
  // Show analysis progress with cancel button
  if (isAnalyzing && !hasVideo) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <div className="mb-6">
              <Loader2 className="h-12 w-12 text-primary mx-auto mb-4 animate-spin" />
              <h2 className="text-xl font-semibold mb-2">Analyzing Video...</h2>
              <p className="text-muted-foreground mb-4">Our AI is finding the best viral moments.</p>
            </div>
            
            {/* Progress Bar */}
            <div className="w-full max-w-xs mx-auto mb-4">
              <div className="h-3 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-primary transition-all duration-300 ease-out" 
                  style={{ width: `${analysisJob?.progress || 0}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-muted-foreground mt-2">
                <span>0%</span>
                <span>{analysisJob?.progress || 0}%</span>
                <span>100%</span>
              </div>
              <p className="text-sm text-muted-foreground mt-2 text-center">
                {analysisJob?.progress ? `${analysisJob.progress}% complete` : 'Starting analysis...'}
              </p>
            </div>
            
            {/* Cancel Button */}
            <Button 
              variant="outline" 
              onClick={handleCancelAnalysis} 
              disabled={isCancelling}
              className="w-full max-w-xs"
            >
              {isCancelling ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Cancelling...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <X className="h-4 w-4" />
                  Stop Analysis
                </span>
              )}
            </Button>
            
            <p className="text-xs text-muted-foreground mt-4">
              You can navigate away - analysis will continue in background.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }
  
  // Analysis failed but we have no video
  if (analysisFailed && !hasVideo) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Analysis Failed</h2>
            <p className="text-muted-foreground mb-6">{analysisJob?.errorMessage || 'Unknown error occurred'}</p>
            <div className="flex gap-3 justify-center">
              <Button variant="outline" onClick={handleGoHome}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Go Home
              </Button>
              <Button onClick={() => setAnalysisJob(null)}>
                <RotateCcw className="h-4 w-4 mr-2" />
                Try Again
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }
  
  // ... rest of the component (hasVideo === true)
  // At this point, currentVideo is guaranteed to exist (hasVideo === true)
  const video = currentVideo!
  const videoUrl = `https://www.youtube.com/watch?v=${video.youtubeId}`
  
  const handleCreateClip = async () => {
    if (!currentVideo) return
    if (clipEnd - clipStart < 5) {
      toast({ title: "Too Short", description: "Clip must be at least 5 seconds", variant: "destructive" })
      return
    }
    if (clipEnd - clipStart > 60) {
      toast({ title: "Too Long", description: "Clip cannot exceed 60 seconds", variant: "destructive" })
      return
    }
    
    setIsCreating(true)
    try {
      const response = await api.createClip({
        videoId: currentVideo.id,
        startTime: clipStart,
        endTime: clipEnd,
        settings,
      })
      
      if (response.success && response.data) {
        addClip(response.data)
        setSelectedClip(response.data)
        toast({ title: "Clip Created!", description: "Your clip is being processed. Check the Clips page for status." })
        navigate('/clips')
      } else {
        throw new Error(response.error || 'Failed to create clip')
      }
    } catch (error: any) {
      toast({ title: "Error", description: error.response?.data?.error || "Failed to create clip", variant: "destructive" })
    } finally {
      setIsCreating(false)
    }
  }
  
  const selectMoment = (moment: { start: number; end: number }) => {
    setClipStart(moment.start)
    setClipEnd(Math.min(moment.end, moment.start + 60))
    setCurrentTime(moment.start)
  }
  
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur sticky top-0 z-10">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={handleGoHome} title="Go Home">
              <Home className="h-5 w-5" />
            </Button>
            <h1 className="font-semibold text-lg truncate max-w-xs">{currentVideo?.title}</h1>
          </div>
          
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowSettings(!showSettings)}>
              <Layout className="h-4 w-4 mr-2" />
              Settings
            </Button>
            <Button onClick={handleCreateClip} disabled={isCreating} className="bg-primary">
              {isCreating ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Scissors className="h-4 w-4" />
                  Create Clip
                </span>
              )}
            </Button>
          </div>
        </div>
        
        {/* Settings Panel */}
        {showSettings && (
          <div className="border-t p-4 bg-muted/30 animate-slide-down">
            <div className="container mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <Label className="block mb-1">Aspect Ratio</Label>
                <select
                  value={settings.aspectRatio}
                  onChange={(e) => setSettings(s => ({ ...s, aspectRatio: e.target.value as any }))}
                  className="w-full h-10 px-3 border border-input bg-background rounded-md text-sm"
                >
                  <option value="9:16">9:16 (Shorts/Reels/TikTok)</option>
                  <option value="16:9">16:9 (Horizontal)</option>
                  <option value="1:1">1:1 (Square)</option>
                  <option value="4:5">4:5 (Portrait)</option>
                </select>
              </div>
              <div>
                <Label className="block mb-1">Quality</Label>
                <select
                  value={settings.quality}
                  onChange={(e) => setSettings(s => ({ ...s, quality: e.target.value as any }))}
                  className="w-full h-10 px-3 border border-input bg-background rounded-md text-sm"
                >
                  <option value="720p">720p</option>
                  <option value="1080p">1080p</option>
                  <option value="4k">4K</option>
                </select>
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-2 cursor-pointer w-full">
                  <input
                    type="checkbox"
                    checked={settings.captions}
                    onChange={(e) => setSettings(s => ({ ...s, captions: e.target.checked }))}
                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <span className="text-sm">Auto Captions</span>
                </label>
              </div>
            </div>
          </div>
        )}
      </header>
      
      {/* Main Content */}
      <main className="flex-1 container mx-auto px-4 py-6 w-full">
        <div className="grid lg:grid-cols-3 gap-6 h-[calc(100vh-160px)] min-h-[600px]">
          {/* Video Player + Timeline */}
          <div className="lg:col-span-2 flex flex-col gap-4 min-w-0">
            <VideoPlayer
              url={videoUrl}
              currentTime={currentTime}
              onTimeUpdate={setCurrentTime}
              onDuration={setDuration}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              playbackRate={playbackRate}
              muted={muted}
            />
            
            <Timeline
              duration={duration}
              currentTime={currentTime}
              clipStart={clipStart}
              clipEnd={clipEnd}
              viralMoments={viralMoments}
              onClipStartChange={setClipStart}
              onClipEndChange={setClipEnd}
              onSeek={setCurrentTime}
              onPlayPause={() => setIsPlaying(!isPlaying)}
              isPlaying={isPlaying}
            />
            
            {/* Player Controls */}
            <div className="flex items-center justify-between p-4 bg-card border rounded-lg">
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" onClick={() => setCurrentTime(Math.max(0, currentTime - 10))} title="Rewind 10s">
                  <SkipBack className="h-5 w-5" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => setIsPlaying(!isPlaying)} title={isPlaying ? 'Pause' : 'Play'}>
                  {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                </Button>
                <Button variant="ghost" size="icon" onClick={() => setCurrentTime(Math.min(duration, currentTime + 10))} title="Forward 10s">
                  <SkipForward className="h-5 w-5" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => setMuted(!muted)} title={muted ? 'Unmute' : 'Mute'}>
                  {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                </Button>
              </div>
              
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <span>{formatTime(currentTime)} / {formatTime(duration)}</span>
                <select
                  value={playbackRate}
                  onChange={(e) => setPlaybackRate(parseFloat(e.target.value))}
                  className="h-8 px-2 border border-input bg-background rounded text-sm"
                >
                  <option value="0.5">0.5x</option>
                  <option value="1">1x</option>
                  <option value="1.5">1.5x</option>
                  <option value="2">2x</option>
                </select>
              </div>
              
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" title="Fullscreen">
                  <Maximize2 className="h-5 w-5" />
                </Button>
              </div>
            </div>
          </div>
          
          {/* Sidebar - Viral Moments */}
          <div className="flex flex-col gap-4 min-w-0">
            <Card className="flex-1 overflow-hidden">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Viral Moments
                  <span className="text-sm font-normal text-muted-foreground">{viralMoments.length} detected</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 overflow-y-auto flex-1">
                {viralMoments.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">
                    <Type className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                    <p>No viral moments detected</p>
                    <p className="text-sm mt-1">Try manually selecting a clip on the timeline</p>
                  </div>
                ) : (
                  <div className="divide-y">
                    {viralMoments.map((moment, index) => (
                      <button
                        key={index}
                        onClick={() => selectMoment(moment)}
                        className="w-full p-4 text-left hover:bg-muted/50 transition-colors flex items-start gap-3"
                      >
                        <div className="w-20 h-11 rounded bg-muted flex-shrink-0 relative overflow-hidden">
                          <img
                            src={getYouTubeThumbnail(video.youtubeId, 'mq')}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                            <span className="text-xs text-white font-medium">{formatTime(moment.start)}</span>
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{moment.label}</p>
                          <p className="text-sm text-muted-foreground">
                            {formatTime(moment.start)} - {formatTime(moment.end)} ({formatTime(moment.end - moment.start)})
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <div className="h-1.5 flex-1 bg-muted rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-primary rounded-full" 
                                style={{ width: `${moment.score}%` }}
                              />
                            </div>
                            <span className="text-xs text-primary font-medium">{moment.score}%</span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
            
            {/* Video Info */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <img
                    src={getYouTubeThumbnail(video.youtubeId, 'hq')}
                    alt=""
                    className="w-16 h-9 rounded object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{video.title}</p>
                    <p className="text-sm text-muted-foreground">{video.channelName}</p>
                    <p className="text-sm text-muted-foreground">{formatTime(video.duration)} • {video.youtubeId}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}