"use client"

import * as React from "react"
import { Link, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowRight, Play, Scissors, Zap, Clock, CheckCircle } from "lucide-react"
import { useStore } from "@/store"
import { api } from "@/services/api"
import { extractYouTubeId, getYouTubeThumbnail } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"

export function Landing() {
  const navigate = useNavigate()
  const { setAuth, setCurrentVideo, setViralMoments, setAnalysisJob } = useStore()
  const { toast } = useToast()
  const [url, setUrl] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(false)
  const [preview, setPreview] = React.useState<{ videoId: string; title?: string } | null>(null)
  
  React.useEffect(() => {
    const videoId = extractYouTubeId(url)
    if (videoId) {
      setPreview({ videoId })
      // Try to fetch title via oEmbed
      fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`)
        .then(res => res.json())
        .then(data => setPreview(p => p ? { ...p, title: data.title } : null))
        .catch(() => {})
    } else {
      setPreview(null)
    }
  }, [url])
  
  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!url.trim()) return
    
    setIsLoading(true)
    try {
      const response = await api.analyzeVideo(url)
      if (response.success && response.data?.jobId) {
        // Poll for job completion
        const jobId = response.data.jobId
        await pollJob(jobId)
      } else if (response.success && response.data?.moments) {
        // Already analyzed
        setCurrentVideo(response.data.videoInfo)
        setViralMoments(response.data.moments)
        navigate('/editor')
      } else {
        toast({ title: "Error", description: response.error || "Failed to analyze video", variant: "destructive" })
      }
    } catch (error: any) {
      toast({ title: "Error", description: error.response?.data?.error || "Failed to analyze video", variant: "destructive" })
    } finally {
      setIsLoading(false)
    }
  }
  
  const pollJob = async (jobId: string) => {
    const maxAttempts = 60
    for (let i = 0; i < maxAttempts; i++) {
      await new Promise(resolve => setTimeout(resolve, 2000))
      try {
        const response = await api.getAnalysisJob(jobId)
        if (response.success && response.data) {
          const job = response.data
          if (job.status === 'COMPLETED' && job.output) {
            setCurrentVideo(job.output.videoInfo)
            setViralMoments(job.output.moments)
            setAnalysisJob(null)
            navigate('/editor')
            return
          } else if (job.status === 'FAILED') {
            throw new Error(job.errorMessage || 'Analysis failed')
          }
        }
      } catch (error) {
        console.error('Polling error:', error)
      }
    }
    toast({ title: "Timeout", description: "Analysis is taking longer than expected. Please check the editor.", variant: "destructive" })
    navigate('/editor')
  }
  
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="relative overflow-hidden py-20 lg:py-32">
        <div className="container mx-auto px-4 text-center">
          <div className="max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary mb-6">
              <Zap className="h-4 w-4" />
              <span className="text-sm font-medium">New: AI-powered viral moment detection</span>
            </div>
            <h1 className="text-4xl lg:text-6xl font-bold tracking-tight mb-6">
              Clip Viral Moments from <span className="text-primary">Any YouTube Video</span>
            </h1>
            <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
              Paste a YouTube URL, let our AI find the best moments, or manually select your perfect 30-60 second clip. Export directly to Shorts, Reels, and TikTok.
            </p>
            
            {/* URL Input */}
            <form onSubmit={handleAnalyze} className="w-full max-w-2xl mx-auto">
              <div className="relative flex gap-2">
                <div className="relative flex-1">
                  <Play className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input
                    placeholder="Paste YouTube URL here..."
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    className="pl-10 py-3 text-lg"
                    disabled={isLoading}
                  />
                </div>
                <Button type="submit" size="lg" className="px-8 py-3" disabled={isLoading || !url.trim()}>
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>
                      Analyzing...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      Analyze Video
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  )}
                </Button>
              </div>
              <p className="text-sm text-muted-foreground mt-2 text-center">
                Supports youtube.com/watch?v=, youtu.be/, youtube.com/shorts/, and embed links
              </p>
            </form>
            
            {/* Preview */}
            {preview && (
              <div className="mt-8 p-4 bg-muted/50 rounded-lg text-left">
                <div className="flex items-start gap-4">
                  <img
                    src={getYouTubeThumbnail(preview.videoId, 'mq')}
                    alt="Video preview"
                    className="w-32 h-18 rounded object-cover flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{preview.title || 'Loading video title...'}</p>
                    <p className="text-sm text-muted-foreground">Ready to analyze</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
      
      {/* Features */}
      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold mb-4">Why Choose Clipper?</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">Everything you need to create viral clips in minutes, not hours.</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-6">
            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardContent className="p-6">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <Zap className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>AI Viral Detection</CardTitle>
                <CardDescription>
                  Our AI analyzes audio peaks, visual changes, and transcript keywords to automatically find the most engaging moments.
                </CardDescription>
              </CardContent>
            </Card>
            
            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardContent className="p-6">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <Scissors className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>Frame-Accurate Editing</CardTitle>
                <CardDescription>
                  Precise timeline with draggable handles, keyboard shortcuts, and preset durations for perfect clips every time.
                </CardDescription>
              </CardContent>
            </Card>
            
            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardContent className="p-6">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <Clock className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>Multi-Platform Export</CardTitle>
                <CardDescription>
                  One-click export to YouTube Shorts, Instagram Reels, TikTok with optimal aspect ratios (9:16, 1:1, 4:5).
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
      
      {/* How it works */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold mb-4">How It Works</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">Three simple steps to your perfect clip.</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: "01", title: "Paste URL", description: "Enter any YouTube video URL. We'll fetch the video and analyze it for viral moments." },
              { step: "02", title: "Select Moment", description: "Choose from AI-detected highlights or manually scrub the timeline to find your perfect clip." },
              { step: "03", title: "Export & Share", description: "Customize aspect ratio, add captions, and publish directly to social platforms or download." },
            ].map(({ step, title, description }) => (
              <div key={step} className="text-center">
                <div className="text-4xl font-bold text-primary/20 mb-4">{step}</div>
                <h3 className="text-xl font-semibold mb-2">{title}</h3>
                <p className="text-muted-foreground">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      
      {/* CTA */}
      <section className="py-20 bg-primary text-primary-foreground">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl lg:text-4xl font-bold mb-4">Ready to Create Your First Clip?</h2>
          <p className="text-primary-foreground/80 mb-8 max-w-2xl mx-auto">Join thousands of creators making viral content effortlessly.</p>
          <Button size="lg" variant="secondary" className="px-10 py-4" onClick={() => navigate('/editor')}>
            Get Started Free
            <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        </div>
      </section>
      
      {/* Footer */}
      <footer className="py-8 border-t">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>Clipper - Create viral clips from YouTube videos</p>
        </div>
      </footer>
    </div>
  )
}