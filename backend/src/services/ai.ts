import { VideoMetadata, ViralMoment } from '../types/index.js'

const VIRAL_KEYWORDS = [
  'unbelievable', 'incredible', 'amazing', 'shocking', 'mind blown',
  'wait for it', 'plot twist', 'you won\'t believe', 'omg', 'wtf',
  'lol', 'lmao', 'rofl', 'dying', 'dead', 'crying', 'tears',
  'epic', 'legendary', 'goat', 'fire', 'lit', 'slay',
  'reaction', 'react', 'first time', 'try not to laugh',
  'challenge', 'fail', 'win', 'clutch', 'comeback',
  'secret', 'hidden', 'exposed', 'revealed', 'truth',
  'hack', 'trick', 'tip', 'pro tip', 'life hack',
]

const ENGAGEMENT_PATTERNS = [
  /comment below/i,
  /subscribe/i,
  /like this/i,
  /share this/i,
  /follow for/i,
  /part \d/i,
  /wait for it/i,
  /you won't believe/i,
]

export async function detectViralMoments(
  video: VideoMetadata,
  transcript?: { text: string; start: number; duration: number }[]
): Promise<ViralMoment[]> {
  const moments: ViralMoment[] = []
  
  if (transcript && transcript.length > 0) {
    const transcriptMoments = analyzeTranscript(transcript, video.duration)
    moments.push(...transcriptMoments)
  }
  
  const audioMoments = await analyzeAudioPeaks(video)
  moments.push(...audioMoments)
  
  const visualMoments = await analyzeVisualChanges(video)
  moments.push(...visualMoments)
  
  return deduplicateAndRank(moments, video.duration)
}

function analyzeTranscript(
  transcript: { text: string; start: number; duration: number }[],
  videoDuration: number
): ViralMoment[] {
  const moments: ViralMoment[] = []
  const windowSize = 30 // seconds
  
  for (let i = 0; i < transcript.length; i++) {
    const segment = transcript[i]
    const text = segment.text.toLowerCase()
    
    let score = 0
    let reasons: string[] = []
    
    for (const keyword of VIRAL_KEYWORDS) {
      if (text.includes(keyword)) {
        score += 15
        reasons.push(`Keyword: "${keyword}"`)
      }
    }
    
    for (const pattern of ENGAGEMENT_PATTERNS) {
      if (pattern.test(text)) {
        score += 10
        reasons.push(`Pattern: ${pattern.source}`)
      }
    }
    
    // Exclamation marks and caps indicate excitement
    const exclamations = (segment.text.match(/!/g) || []).length
    const capsWords = (segment.text.match(/\b[A-Z]{3,}\b/g) || []).length
    score += exclamations * 3
    score += capsWords * 2
    
    // Question marks can indicate hooks
    const questions = (segment.text.match(/\?/g) || []).length
    score += questions * 2
    
    if (score > 20) {
      const start = Math.max(0, segment.start - 5)
      const end = Math.min(videoDuration, segment.start + segment.duration + 5)
      
      moments.push({
        start,
        end,
        score: Math.min(100, score),
        label: generateLabel(text, reasons),
        reason: reasons.join('; '),
      })
    }
  }
  
  return moments
}

async function analyzeAudioPeaks(video: VideoMetadata): Promise<ViralMoment[]> {
  // Placeholder for actual audio analysis
  // In production, this would use FFmpeg's astats or silencedetect filters
  // or integrate with a service like AssemblyAI for audio intelligence
  return []
}

async function analyzeVisualChanges(video: VideoMetadata): Promise<ViralMoment[]> {
  // Placeholder for scene detection
  // In production, use PySceneDetect or FFmpeg's scene detection filter
  return []
}

function generateLabel(text: string, reasons: string[]): string {
  const keywords = reasons.filter(r => r.startsWith('Keyword')).map(r => r.split('"')[1])
  if (keywords.length > 0) return `${keywords[0].charAt(0).toUpperCase() + keywords[0].slice(1)} moment`
  if (reasons.some(r => r.includes('exclamation'))) return 'Excited reaction'
  if (reasons.some(r => r.includes('question'))) return 'Hook moment'
  return 'Viral moment'
}

function deduplicateAndRank(moments: ViralMoment[], videoDuration: number): ViralMoment[] {
  const minGap = 15 // minimum seconds between moments
  
  moments.sort((a, b) => b.score - a.score)
  
  const filtered: ViralMoment[] = []
  
  for (const moment of moments) {
    const overlaps = filtered.some(
      f => Math.abs(f.start - moment.start) < minGap || Math.abs(f.end - moment.end) < minGap
    )
    if (!overlaps) {
      filtered.push(moment)
    }
  }
  
  return filtered
    .sort((a, b) => a.start - b.start)
    .slice(0, 10)
}

export async function generateClipMetadata(
  video: VideoMetadata,
  clip: { start: number; end: number; title?: string }
): Promise<{ title: string; description: string; tags: string[] }> {
  const duration = clip.end - clip.start
  
  let title = clip.title || `${video.title} - Clip`
  if (title.length > 100) title = title.slice(0, 97) + '...'
  
  const description = `Clip from "${video.title}" by ${video.channelName || 'Unknown'}\n\nOriginal: ${video.url}`
  
  const tags = [
    video.channelName,
    'clips',
    'viral',
    'shorts',
    'highlights',
  ].filter(Boolean) as string[]
  
  return { title, description, tags }
}