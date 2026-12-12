import { FastifyInstance, FastifyReply } from 'fastify'
import { z } from 'zod'
import prisma from '../utils/prisma.js'
import { authenticate, AuthRequest, generateToken, hashPassword, verifyPassword } from '../middleware/auth.js'

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1).max(100).optional(),
})

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
})

function getZodErrorDetails(error: z.ZodError): z.ZodIssue[] {
  return error.issues
}

export async function authRoutes(fastify: FastifyInstance) {
  fastify.post('/register', async (request, reply: FastifyReply) => {
    const parseResult = registerSchema.safeParse(request.body)
    if (!parseResult.success) {
      return reply.status(400).send({ success: false, error: 'Invalid input', details: getZodErrorDetails(parseResult.error) })
    }
    
    const { email, password, name } = parseResult.data
    
    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      return reply.status(409).send({ success: false, error: 'Email already registered' })
    }
    
    const passwordHash = await hashPassword(password)
    const user = await prisma.user.create({
      data: { email, passwordHash, name },
    })
    
    const token = generateToken({ id: user.id, email: user.email })
    
    return reply.status(201).send({
      success: true,
      data: { user: { id: user.id, email: user.email, name: user.name }, token },
    })
  })
  
  fastify.post('/login', async (request, reply: FastifyReply) => {
    const parseResult = loginSchema.safeParse(request.body)
    if (!parseResult.success) {
      return reply.status(400).send({ success: false, error: 'Invalid input', details: getZodErrorDetails(parseResult.error) })
    }
    
    const { email, password } = parseResult.data
    
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user || !user.passwordHash) {
      return reply.status(401).send({ success: false, error: 'Invalid credentials' })
    }
    
    const valid = await verifyPassword(password, user.passwordHash)
    if (!valid) {
      return reply.status(401).send({ success: false, error: 'Invalid credentials' })
    }
    
    const token = generateToken({ id: user.id, email: user.email })
    
    return reply.send({
      success: true,
      data: { user: { id: user.id, email: user.email, name: user.name }, token },
    })
  })
  
  fastify.get('/me', { preHandler: authenticate }, async (request: AuthRequest, reply: FastifyReply) => {
    const user = await prisma.user.findUnique({
      where: { id: request.user!.id },
      select: { id: true, email: true, name: true, avatarUrl: true, createdAt: true },
    })
    
    return reply.send({ success: true, data: user })
  })
}