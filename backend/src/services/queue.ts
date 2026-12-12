import prisma from '../utils/prisma.js'
import { JobInput, JobType, JobStatus } from '../types/index.js'
import { extractVideoInfo, downloadVideo, extractClip, generateThumbnail, generatePreviewGif } from './video.js'
import { detectViralMoments, generateClipMetadata } from './ai.js'
import { v4 as uuidv4 } from 'uuid'

type JobHandler = (jobId: string, input: JobInput) => Promise<void>

const handlers: Record<JobType, JobHandler> = {
  ANALYZE_VIDEO: handleAnalyzeVideo,
  EXTRACT_CLIP: handleExtractClip,
  GENERATE_CAPTIONS: handleGenerateCaptions,
  GENERATE_THUMBNAIL: handleGenerateThumbnail,
}

export async function createJob(input: JobInput, userId?: string): Promise<string> {
  const videoId = input.videoId || (input.params.videoId as string)
  
  const job = await prisma.job.create({
    data: {
      userId,
      videoId,
      type: input.type,
      status: 'PENDING',
      input: input.params as any,
    },
  })
  
  processJob(job.id).catch(console.error)
  
  return job.id
}

export async function getJobStatus(jobId: string) {
  return prisma.job.findUnique({ where: { id: jobId } })
}

async function processJob(jobId: string) {
  const job = await prisma.job.findUnique({ where: { id: jobId } })
  if (!job) return
  
  await prisma.job.update({
    where: { id: jobId },
    data: { status: 'PROCESSING', startedAt: new Date(), progress: 0 },
  })
  
  try {
    const handler = handlers[job.type as JobType]
    if (!handler) throw new Error(`No handler for job type: ${job.type}`)
    
    await handler(jobId, { type: job.type, params: job.input as any, videoId: job.videoId || undefined })
    
    await prisma.job.update({
      where: { id: jobId },
      data: { status: 'COMPLETED', completedAt: new Date(), progress: 100 },
    })
  } catch (error) {
    console.error(`Job ${jobId} failed:`, error)
    await prisma.job.update({
      where: { id: jobId },
      data: {
        status: 'FAILED',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
        completedAt: new Date(),
      },
    })
  }
}

async function handleAnalyzeVideo(jobId: string, input: JobInput) {
  const { url } = input.params as { url: string }
  
  await updateProgress(jobId, 10)
  
  const videoInfo = await extractVideoInfo(url)
  
  await updateProgress(jobId, 40)
  
  let video = await prisma.video.findUnique({ where: { youtubeId: videoInfo.id } })
  
  if (!video) {
    video = await prisma.video.create({
      data: {
        youtubeId: videoInfo.id,
        url: videoInfo.url,
        title: videoInfo.title,
        duration: videoInfo.duration,
        thumbnailUrl: videoInfo.thumbnailUrl,
        channelName: videoInfo.channelName,
        channelId: videoInfo.channelId,
        metadata: videoInfo as any,
      },
    })
  }
  
  await updateProgress(jobId, 60)
  
  const transcript = await fetchTranscript(videoInfo.id)
  const moments = await detectViralMoments(videoInfo, transcript)
  
  await updateProgress(jobId, 90)
  
  await prisma.job.update({
    where: { id: jobId },
    data: {
      output: { videoId: video.id, moments, videoInfo } as any,
      videoId: video.id,
    },
  })
  
  await updateProgress(jobId, 100)
}

async function handleExtractClip(jobId: string, input: JobInput) {
  const { clipId } = input.params as { clipId: string }
  
  await updateProgress(jobId, 10)
  
  const clip = await prisma.clip.findUnique({
    where: { id: clipId },
    include: { video: true },
  })
  
  if (!clip) throw new Error('Clip not found')
  
  await updateProgress(jobId, 20)
  
  const videoPath = await downloadVideoIfNeeded(clip.video)
  
  await updateProgress(jobId, 50)
  
  const outputDir = `storage/clips/${clip.id}`
  const outputPath = `${outputDir}/clip.mp4`
  
  await extractClip(videoPath, outputPath, clip.startTime, clip.endTime, clip.settings as any)
  
  await updateProgress(jobId, 80)
  
  const thumbnailPath = `${outputDir}/thumb.jpg`
  await generateThumbnail(outputPath, thumbnailPath, (clip.endTime - clip.startTime) / 2)
  
  await updateProgress(jobId, 90)
  
  await prisma.clip.update({
    where: { id: clipId },
    data: {
      status: 'COMPLETED',
      outputPath,
      thumbnailUrl: `/api/clips/${clip.id}/thumbnail`,
    },
  })
  
  await updateProgress(jobId, 100)
}

async function handleGenerateCaptions(jobId: string, input: JobInput) {
  // Placeholder for caption generation (Whisper integration)
  await updateProgress(jobId, 100)
}

async function handleGenerateThumbnail(jobId: string, input: JobInput) {
  const { clipId } = input.params as { clipId: string }
  
  const clip = await prisma.clip.findUnique({
    where: { id: clipId },
  })
  
  if (!clip || !clip.outputPath) throw new Error('Clip not found or not processed')
  
  const thumbnailPath = `storage/clips/${clipId}/thumb.jpg`
  await generateThumbnail(clip.outputPath, thumbnailPath)
  
  await prisma.clip.update({
    where: { id: clipId },
    data: { thumbnailUrl: `/api/clips/${clipId}/thumbnail` },
  })
  
  await updateProgress(jobId, 100)
}

async function updateProgress(jobId: string, progress: number) {
  await prisma.job.update({
    where: { id: jobId },
    data: { progress },
  })
}

async function fetchTranscript(videoId: string): Promise<{ text: string; start: number; duration: number }[] | undefined> {
  try {
    const command = `yt-dlp --write-auto-sub --sub-lang en --skip-download --sub-format json3 -o - "https://youtube.com/watch?v=${videoId}"`
    const output = execSync(command, { encoding: 'utf-8', maxBuffer: 10 * 1024 * 1024 })
    // Parse WebVTT/JSON3 format - simplified
    return parseTranscript(output)
  } catch {
    return undefined
  }
}

function parseTranscript(output: string): { text: string; start: number; duration: number }[] {
  try {
    const lines = output.trim().split('\n')
    const events = JSON.parse(lines.find(l => l.startsWith('{')) || '{}').events || []
    
    return events
      .filter((e: any) => e.segs)
      .map((e: any) => ({
        text: e.segs.map((s: any) => s.utf8 || '').join(''),
        start: e.tStartMs / 1000,
        duration: e.dDurationMs / 1000,
      }))
      .filter((e: any) => e.text.trim().length > 0)
  } catch {
    return []
  }
}

async function downloadVideoIfNeeded(video: any): Promise<string> {
  const videoPath = `storage/videos/${video.youtubeId}.mp4`
  const { existsSync } = await import('fs')
  
  if (existsSync(videoPath)) return videoPath
  
  const { mkdirSync } = await import('fs')
  mkdirSync(`storage/videos`, { recursive: true })
  
  await downloadVideo(video.url, videoPath)
  return videoPath
}

import { execSync } from 'child_process'