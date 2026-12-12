"use client"

import * as React from "react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { useStore } from "@/store"
import { api } from "@/services/api"
import { formatTime, getYouTubeThumbnail } from "@/lib/utils"
import { 
  Download, Share2, Trash2, Play, ExternalLink,
  Loader2, CheckCircle, AlertTriangle, Clock,
  Copy, Check
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function Clips() {
  const navigate = useNavigate()
  const { clips, clipsPagination, setClips, removeClip, user, token } = useStore()
  const { toast } = useToast()
  const [activeTab, setActiveTab] = React.useState<'all' | 'completed' | 'processing' | 'failed'>('all')
  const [page, setPage] = React.useState(1)
  const [isLoading, setIsLoading] = React.useState(false)
  const [downloading, setDownloading] = React.useState<string | null>(null)
  const [copiedUrl, setCopiedUrl] = React.useState<string | null>(null)
  
  React.useEffect(() => {
    loadClips()
  }, [activeTab, page])
  
  const loadClips = async () => {
    setIsLoading(true)
    try {
      const status = activeTab === 'all' ? undefined : activeTab.toUpperCase()
      const response = await api.getClips(page, 20, status)
      if (response.success) {
        setClips(response.data.items, response.data)
      }
    } catch (error: any) {
      toast({ title: "Error", description: "Failed to load clips", variant: "destructive" })
    } finally {
      setIsLoading(false)
    }
  }
  
  const handleDownload = async (clip: any) => {
    if (!clip.outputPath && !clip.outputUrl) {
      toast({ title: "Not Ready", description: "Clip is still processing", variant: "destructive" })
      return
    }
    
    setDownloading(clip.id)
    try {
      const url = clip.outputUrl || `${api.getClipUrl(clip.id)}`
      const a = document.createElement('a')
      a.href = url
      a.download = `${clip.video?.title || 'clip'}-${clip.id}.mp4`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      toast({ title: "Download Started", description: "Your clip is downloading" })
    } catch (error) {
      toast({ title: "Error", description: "Failed to download clip", variant: "destructive" })
    } finally {
      setDownloading(null)
    }
  }
  
  const handleCopyUrl = async (clip: any) => {
    const url = clip.outputUrl || `${window.location.origin}/api/clips/${clip.id}/file`
    await navigator.clipboard.writeText(url)
    setCopiedUrl(clip.id)
    setTimeout(() => setCopiedUrl(null), 2000)
    toast({ title: "Copied!", description: "Download link copied to clipboard" })
  }
  
  const handleDelete = async (clip: any) => {
    if (!confirm('Are you sure you want to delete this clip?')) return
    
    try {
      await api.deleteClip(clip.id)
      removeClip(clip.id)
      toast({ title: "Deleted", description: "Clip has been removed" })
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete clip", variant: "destructive" })
    }
  }
  
  const getStatusBadge = (status: string) => {
    const badges: Record<string, { label: string; className: string; icon: React.ReactNode }> = {
      COMPLETED: { label: 'Ready', className: 'bg-green-100 text-green-800', icon: <CheckCircle className="h-3 w-3" /> },
      PROCESSING: { label: 'Processing', className: 'bg-blue-100 text-blue-800', icon: <Loader2 className="h-3 w-3 animate-spin" /> },
      PENDING: { label: 'Queued', className: 'bg-yellow-100 text-yellow-800', icon: <Clock className="h-3 w-3" /> },
      FAILED: { label: 'Failed', className: 'bg-red-100 text-red-800', icon: <AlertTriangle className="h-3 w-3" /> },
    }
    return badges[status] || { label: status, className: 'bg-gray-100 text-gray-800', icon: null }
  }
  
  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <h2 className="text-xl font-semibold mb-2">Sign In Required</h2>
            <p className="text-muted-foreground mb-6">Please sign in to view your clips.</p>
            <Button onClick={() => navigate('/login')}>Sign In</Button>
          </CardContent>
        </Card>
      </div>
    )
  }
  
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card/50 backdrop-blur sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/editor')}>
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            </Button>
            <h1 className="font-semibold text-xl">My Clips</h1>
          </div>
          <Button variant="outline" onClick={() => navigate('/editor')}>
            <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            New Clip
          </Button>
        </div>
      </header>
      
      <main className="container mx-auto px-4 py-6">
        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'all' | 'completed' | 'processing' | 'failed')} className="w-full mb-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="all">All ({clipsPagination.total})</TabsTrigger>
            <TabsTrigger value="completed">Ready</TabsTrigger>
            <TabsTrigger value="processing">Processing</TabsTrigger>
            <TabsTrigger value="failed">Failed</TabsTrigger>
          </TabsList>
        </Tabs>
        
        {/* Clips Grid */}
        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[1,2,3,4,5,6].map(i => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4">
                  <div className="aspect-video bg-muted rounded mb-3" />
                  <div className="h-4 bg-muted rounded w-3/4 mb-2" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : clips.length === 0 ? (
          <div className="text-center py-16">
            <svg className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
            <h2 className="text-xl font-semibold mb-2">No Clips Yet</h2>
            <p className="text-muted-foreground mb-6">Create your first clip from a YouTube video</p>
            <Button onClick={() => navigate('/editor')}>Create Clip</Button>
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {clips.map(clip => {
                const badge = getStatusBadge(clip.status)
                const isReady = clip.status === 'COMPLETED'
                return (
                  <Card key={clip.id} className="overflow-hidden flex flex-col">
                    <div className="relative aspect-video bg-muted">
                      {clip.thumbnailUrl ? (
                        <img
                          src={clip.thumbnailUrl}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <img
                          src={getYouTubeThumbnail(clip.video?.youtubeId || '', 'mq')}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      )}
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                        {isReady ? (
                          <Button size="lg" onClick={() => handleDownload(clip)} disabled={downloading === clip.id}>
                            {downloading === clip.id ? <Loader2 className="h-5 w-5 animate-spin" /> : <Download className="h-5 w-5" />}
                          </Button>
                        ) : (
                          <Loader2 className="h-8 w-8 text-white animate-spin" />
                        )}
                      </div>
                      <div className="absolute top-2 right-2">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${badge.className} flex items-center gap-1`}>
                          {badge.icon}
                          {badge.label}
                        </span>
                      </div>
                      <div className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                        {formatTime(clip.duration)}
                      </div>
                    </div>
                    <CardContent className="p-3 flex-1 flex flex-col">
                      <p className="font-medium truncate mb-1">{clip.video?.title || 'Untitled'}</p>
                      <p className="text-sm text-muted-foreground mb-2">
                        {formatTime(clip.startTime)} - {formatTime(clip.endTime)} • {clip.aspectRatio}
                      </p>
                      <div className="flex items-center gap-2 mt-auto pt-2 border-t">
                        {isReady && (
                          <>
                            <Button variant="ghost" size="icon" onClick={() => handleDownload(clip)} disabled={downloading === clip.id} title="Download">
                              {downloading === clip.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleCopyUrl(clip)} title="Copy Link">
                              {copiedUrl === clip.id ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => window.open(clip.outputUrl || '', '_blank')} title="Open">
                              <ExternalLink className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                        <Button variant="ghost" size="icon" className="ml-auto text-red-500 hover:text-red-600" onClick={() => handleDelete(clip)} title="Delete">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
            
            {/* Pagination */}
            {clipsPagination.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-8">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {page} of {clipsPagination.totalPages}
                </span>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setPage(p => Math.min(clipsPagination.totalPages, p + 1))}
                  disabled={page === clipsPagination.totalPages}
                >
                  Next
                </Button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}