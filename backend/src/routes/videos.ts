import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { z } from 'zod'
import prisma from '../utils/prisma.js'
import { createJob } from '../services/queue.js'
import { validateYouTubeUrl } from '../services/video.js'
import { authenticate, AuthRequest } from '../middleware/auth.js'

function getZodErrorDetails(error: z.ZodError): z.ZodIssue[] {
  return error.issues
}

const analyzeSchema = z.object({
  url: z.string().url(),
})

const clipSchema = z.object({
  videoId: z.string().uuid(),
  startTime: z.number().min(0),
  endTime: z.number().min(0.1),
  settings: z.object({
    aspectRatio: z.enum(['16:9', '9:16', '1:1', '4:5']).optional(),
    quality: z.enum(['720p', '1080p', '4k']).optional(),
    captions: z.boolean().optional(),
    captionStyle: z.object({
      fontSize: z.number().optional(),
      fontFamily: z.string().optional(),
      color: z.string().optional(),
      outlineColor: z.string().optional(),
      outlineWidth: z.number().optional(),
      position: z.enum(['bottom', 'top', 'center']).optional(),
      animation: z.enum(['none', 'karaoke', 'fade', 'typewriter']).optional(),
    }).optional(),
    watermark: z.string().optional(),
  }).optional(),
})

export async function videoRoutes(fastify: FastifyInstance) {
  fastify.post('/analyze', { preHandler: authenticate }, async (request: AuthRequest, reply: FastifyReply) => {
    const parseResult = analyzeSchema.safeParse(request.body)
    if (!parseResult.success) {
      return reply.status(400).send({ success: false, error: 'Invalid URL', details: getZodErrorDetails(parseResult.error) })
    }
    
    const { url } = parseResult.data
    const validation = validateYouTubeUrl(url)
    
    if (!validation.valid) {
      return reply.status(400).send({ success: false, error: 'Invalid YouTube URL' })
    }
    
    const existingVideo = await prisma.video.findUnique({ where: { youtubeId: validation.videoId! } })
    if (existingVideo) {
      const momentsJob = await prisma.job.findFirst({
        where: { videoId: existingVideo.id, type: 'ANALYZE_VIDEO', status: 'COMPLETED' },
        orderBy: { createdAt: 'desc' },
      })
      
      if (momentsJob && momentsJob.output) {
        return reply.send({ success: true, data: momentsJob.output, videoId: existingVideo.id })
      }
    }
    
    const jobId = await createJob({
      type: 'ANALYZE_VIDEO',
      params: { url },
      videoId: existingVideo?.id,
    }, request.user!.id)
    
    return reply.send({ success: true, data: { jobId }, message: 'Analysis started' })
  })
  
  fastify.get('/analyze/:jobId', { preHandler: authenticate }, async (request: AuthRequest, reply: FastifyReply) => {
    const { jobId } = request.params as { jobId: string }
    const job = await prisma.job.findUnique({ where: { id: jobId } })
    
    if (!job || job.userId !== request.user!.id) {
      return reply.status(404).send({ success: false, error: 'Job not found' })
    }
    
    return reply.send({ success: true, data: job })
  })
  
  fastify.post('/clips', { preHandler: authenticate }, async (request: AuthRequest, reply: FastifyReply) => {
    const parseResult = clipSchema.safeParse(request.body)
    if (!parseResult.success) {
      return reply.status(400).send({ success: false, error: 'Invalid input', details: getZodErrorDetails(parseResult.error) })
    }
    
    const { videoId, startTime, endTime, settings } = parseResult.data
    
    if (startTime >= endTime) {
      return reply.status(400).send({ success: false, error: 'Start time must be before end time' })
    }
    
    if (endTime - startTime > 60) {
      return reply.status(400).send({ success: false, error: 'Clip duration cannot exceed 60 seconds' })
    }
    
    if (endTime - startTime < 5) {
      return reply.status(400).send({ success: false, error: 'Clip duration must be at least 5 seconds' })
    }
    
    const video = await prisma.video.findUnique({ where: { id: videoId } })
    if (!video) {
      return reply.status(404).send({ success: false, error: 'Video not found' })
    }
    
    if (endTime > video.duration) {
      return reply.status(400).send({ success: false, error: 'Clip exceeds video duration' })
    }
    
    const clip = await prisma.clip.create({
      data: {
        userId: request.user!.id,
        videoId,
        startTime,
        endTime,
        duration: endTime - startTime,
        settings: settings as any,
        status: 'PENDING',
      },
    })
    
    await createJob({
      type: 'EXTRACT_CLIP',
      params: { clipId: clip.id },
      videoId,
    }, request.user!.id)
    
    return reply.status(201).send({ success: true, data: clip })
  })
  
  fastify.get('/clips', { preHandler: authenticate }, async (request: AuthRequest, reply: FastifyReply) => {
    const page = parseInt((request.query as any).page || '1')
    const pageSize = parseInt((request.query as any).pageSize || '20')
    const status = (request.query as any).status
    
    const where: any = { userId: request.user!.id }
    if (status) where.status = status
    
    const [clips, total] = await Promise.all([
      prisma.clip.findMany({
        where,
        include: { video: { select: { id: true, title: true, thumbnailUrl: true, youtubeId: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.clip.count({ where }),
    ])
    
    return reply.send({
      success: true,
      data: {
        items: clips,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    })
  })
  
  fastify.get('/clips/:id', { preHandler: authenticate }, async (request: AuthRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string }
    const clip = await prisma.clip.findUnique({
      where: { id },
      include: { video: true },
    })
    
    if (!clip || clip.userId !== request.user!.id) {
      return reply.status(404).send({ success: false, error: 'Clip not found' })
    }
    
    return reply.send({ success: true, data: clip })
  })
  
  fastify.delete('/clips/:id', { preHandler: authenticate }, async (request: AuthRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string }
    const clip = await prisma.clip.findUnique({ where: { id } })
    
    if (!clip || clip.userId !== request.user!.id) {
      return reply.status(404).send({ success: false, error: 'Clip not found' })
    }
    
    await prisma.clip.delete({ where: { id } })
    
    return reply.send({ success: true, message: 'Clip deleted' })
  })
  
  fastify.get('/videos/:id', { preHandler: authenticate }, async (request: AuthRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string }
    const video = await prisma.video.findUnique({ where: { id } })
    
    if (!video) {
      return reply.status(404).send({ success: false, error: 'Video not found' })
    }
    
    return reply.send({ success: true, data: video })
  })
}