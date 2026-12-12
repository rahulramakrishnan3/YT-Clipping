import { execSync } from 'child_process'
import { writeFileSync, mkdirSync, existsSync, rmSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { VideoMetadata, ViralMoment, ClipSettings } from '../types/index.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const STORAGE_PATH = process.env.STORAGE_PATH || join(__dirname, '../../../storage')
const UPLOADS_PATH = process.env.UPLOADS_PATH || join(__dirname, '../../../uploads')

if (!existsSync(STORAGE_PATH)) mkdirSync(STORAGE_PATH, { recursive: true })
if (!existsSync(UPLOADS_PATH)) mkdirSync(UPLOADS_PATH, { recursive: true })

export async function extractVideoInfo(url: string): Promise<VideoMetadata> {
  try {
    const cookiesFile = process.env.YT_DLP_COOKIES_FILE
    const cookiesArg = cookiesFile && existsSync(cookiesFile) ? `--cookies "${cookiesFile}"` : ''
    
    const command = `yt-dlp ${cookiesArg} -j --no-playlist "${url}"`
    const output = execSync(command, { encoding: 'utf-8', maxBuffer: 10 * 1024 * 1024 })
    const data = JSON.parse(output.trim())
    
    const formats = data.formats?.filter((f: any) => f.vcodec !== 'none' && f.acodec !== 'none') || []
    const bestFormat = formats
      .sort((a: any, b: any) => (b.height || 0) - (a.height || 0))[0]
    
    const subtitles = data.subtitles ? Object.entries(data.subtitles).flatMap(([lang, subs]: [string, any]) => 
      subs.map((s: any) => ({ lang, name: s.name, url: s.url, ext: s.ext }))
    ) : []
    
    return {
      id: data.id,
      title: data.title,
      duration: data.duration,
      thumbnailUrl: data.thumbnail,
      channelName: data.uploader,
      channelId: data.channel_id,
      url: data.webpage_url || url,
      formats: formats.map((f: any) => ({
        formatId: f.format_id,
        ext: f.ext,
        resolution: f.resolution,
        fps: f.fps,
        vcodec: f.vcodec,
        acodec: f.acodec,
        filesize: f.filesize,
        url: f.url,
        protocol: f.protocol,
        height: f.height,
        width: f.width,
      })),
      subtitles,
    }
  } catch (error) {
    console.error('yt-dlp error:', error)
    throw new Error(`Failed to extract video info: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

export async function downloadVideo(url: string, outputPath: string, formatId?: string): Promise<string> {
  try {
    const cookiesFile = process.env.YT_DLP_COOKIES_FILE
    const cookiesArg = cookiesFile && existsSync(cookiesFile) ? `--cookies "${cookiesFile}"` : ''
    
    const formatArg = formatId ? `-f "${formatId}"` : '-f "bestvideo+bestaudio/best"'
    
    const command = `yt-dlp ${cookiesArg} ${formatArg} --merge-output-format mp4 -o "${outputPath}" "${url}"`
    execSync(command, { encoding: 'utf-8', maxBuffer: 50 * 1024 * 1024 })
    
    return outputPath
  } catch (error) {
    console.error('Download error:', error)
    throw new Error(`Failed to download video: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

export async function extractClip(
  inputPath: string,
  outputPath: string,
  startTime: number,
  endTime: number,
  settings: ClipSettings
): Promise<string> {
  const duration = endTime - startTime
  const aspectRatio = settings.aspectRatio
  const quality = settings.quality
  
  let videoFilter = ''
  
  // Aspect ratio handling
  switch (aspectRatio) {
    case '9:16':
      videoFilter = `crop=ih*9/16:ih:(ow-iw)/2:0,scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2`
      break
    case '1:1':
      videoFilter = `crop=min(iw\,ih):min(iw\,ih),scale=1080:1080:force_original_aspect_ratio=decrease,pad=1080:1080:(ow-iw)/2:(oh-ih)/2`
      break
    case '4:5':
      videoFilter = `crop=ih*4/5:ih:(ow-iw)/2:0,scale=1080:1350:force_original_aspect_ratio=decrease,pad=1080:1350:(ow-iw)/2:(oh-ih)/2`
      break
    default: // 16:9
      videoFilter = `scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2`
  }
  
  // Quality scaling
  const qualityMap: Record<string, string> = {
    '720p': '1280:720',
    '1080p': '1920:1080',
    '4k': '3840:2160',
  }
  const [targetW, targetH] = qualityMap[quality]?.split(':').map(Number) || [1920, 1080]
  
  if (aspectRatio === '16:9') {
    videoFilter = `scale=${targetW}:${targetH}:force_original_aspect_ratio=decrease,pad=${targetW}:${targetH}:(ow-iw)/2:(oh-ih)/2`
  }
  
  // Captions filter
  if (settings.captions && settings.captionStyle) {
    const cs = settings.captionStyle
    const fontSize = cs.fontSize || 24
    const fontColor = cs.color || 'white'
    const outlineColor = cs.outlineColor || 'black'
    const outlineWidth = cs.outlineWidth || 2
    
    // Note: For actual captions, we'd need to burn in subtitles from a file
    // This is a placeholder for the filter structure
  }
  
  // Watermark
  let watermarkFilter = ''
  if (settings.watermark && existsSync(settings.watermark)) {
    watermarkFilter = `[1:v]scale=120:-1[wm];[0:v][wm]overlay=W-w-20:H-h-20`
  }
  
  try {
    let ffmpegCmd = `ffmpeg -y -ss ${startTime} -i "${inputPath}" -t ${duration}`
    
    if (watermarkFilter) {
      ffmpegCmd += ` -i "${settings.watermark}" -filter_complex "${watermarkFilter}"`
    } else if (videoFilter) {
      ffmpegCmd += ` -vf "${videoFilter}"`
    }
    
    ffmpegCmd += ` -c:v libx264 -preset medium -crf 23 -c:a aac -b:a 128k "${outputPath}"`
    
    execSync(ffmpegCmd, { encoding: 'utf-8', maxBuffer: 100 * 1024 * 1024 })
    
    return outputPath
  } catch (error) {
    console.error('FFmpeg error:', error)
    throw new Error(`Failed to extract clip: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

export async function generateThumbnail(videoPath: string, outputPath: string, time: number = 1): Promise<string> {
  try {
    execSync(`ffmpeg -y -ss ${time} -i "${videoPath}" -vframes 1 -vf "scale=320:-1" "${outputPath}"`, {
      encoding: 'utf-8',
    })
    return outputPath
  } catch (error) {
    console.error('Thumbnail error:', error)
    throw new Error(`Failed to generate thumbnail: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

export async function generatePreviewGif(videoPath: string, outputPath: string, startTime: number, duration: number = 3): Promise<string> {
  try {
    execSync(`ffmpeg -y -ss ${startTime} -i "${videoPath}" -t ${duration} -vf "fps=10,scale=320:-1:flags=lanczos" -loop 0 "${outputPath}"`, {
      encoding: 'utf-8',
      maxBuffer: 50 * 1024 * 1024,
    })
    return outputPath
  } catch (error) {
    console.error('GIF error:', error)
    throw new Error(`Failed to generate preview GIF: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

export function getVideoDuration(videoPath: string): number {
  try {
    const output = execSync(`ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${videoPath}"`, {
      encoding: 'utf-8',
    })
    return parseFloat(output.trim())
  } catch {
    return 0
  }
}

export function validateYouTubeUrl(url: string): { valid: boolean; videoId?: string } {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([^&\n?#]+)/,
    /youtube\.com\/embed\/([^&\n?#]+)/,
  ]
  
  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match) return { valid: true, videoId: match[1] }
  }
  
  return { valid: false }
}