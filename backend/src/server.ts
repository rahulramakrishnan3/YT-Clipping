import Fastify from 'fastify'
import cors from '@fastify/cors'
import multipart from '@fastify/multipart'
import staticFiles from '@fastify/static'
import { join, resolve } from 'path'
import { fileURLToPath } from 'url'
import { authRoutes } from './routes/auth.js'
import { videoRoutes } from './routes/videos.js'
import { authenticate, AuthRequest } from './middleware/auth.js'
import prisma from './utils/prisma.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = join(__filename, '..')
const projectRoot = resolve(__dirname, '../..')

const fastify = Fastify({
  logger: process.env.NODE_ENV === 'development',
  routerOptions: { maxParamLength: 1000 },
})

async function start() {
  await fastify.register(cors, {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  })
  
  await fastify.register(multipart, {
    limits: { fileSize: 50 * 1024 * 1024 },
  })
  
  const uploadsPath = resolve(projectRoot, process.env.UPLOADS_PATH || 'uploads')
  await fastify.register(staticFiles, {
    root: uploadsPath,
    prefix: '/uploads/',
  })
  
  const storagePath = resolve(projectRoot, process.env.STORAGE_PATH || 'storage')
  await fastify.register(staticFiles, {
    root: storagePath,
    prefix: '/storage/',
    decorateReply: false,
  })
  
  fastify.decorateRequest('user', undefined)
  
  fastify.addHook('onRequest', async (request: AuthRequest, reply) => {
    request.user = undefined
  })
  
  await fastify.register(authRoutes, { prefix: '/api/auth' })
  await fastify.register(videoRoutes, { prefix: '/api' })
  
  fastify.get('/api/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }))
  
  fastify.setErrorHandler((error, request, reply) => {
    fastify.log.error(error)
    reply.status(500).send({ success: false, error: 'Internal server error' })
  })
  
  fastify.setNotFoundHandler((request, reply) => {
    reply.status(404).send({ success: false, error: 'Not found' })
  })
  
  const port = parseInt(process.env.PORT || '3001')
  
  try {
    await fastify.listen({ port, host: '0.0.0.0' })
    console.log(`Server running on http://localhost:${port}`)
  } catch (err) {
    fastify.log.error(err)
    process.exit(1)
  }
  
  process.on('SIGTERM', async () => {
    await fastify.close()
    await prisma.$disconnect()
    process.exit(0)
  })
}

start()