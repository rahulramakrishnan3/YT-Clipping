import { FastifyRequest, FastifyReply } from 'fastify'
import jwt from 'jsonwebtoken'
import prisma from '../utils/prisma.js'

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key'

export interface AuthRequest extends FastifyRequest {
  user?: { id: string; email: string }
}

export async function authenticate(request: AuthRequest, reply: FastifyReply) {
  try {
    const authHeader = request.headers.authorization
    if (!authHeader?.startsWith('Bearer ')) {
      return reply.status(401).send({ success: false, error: 'No token provided' })
    }
    
    const token = authHeader.slice(7)
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; email: string }
    
    const user = await prisma.user.findUnique({ where: { id: decoded.id } })
    if (!user) {
      return reply.status(401).send({ success: false, error: 'User not found' })
    }
    
    request.user = { id: user.id, email: user.email }
  } catch (error) {
    return reply.status(401).send({ success: false, error: 'Invalid token' })
  }
}

export function generateToken(user: { id: string; email: string }): string {
  return jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' })
}

export async function hashPassword(password: string): Promise<string> {
  const bcrypt = await import('bcryptjs')
  return bcrypt.hash(password, 12)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const bcrypt = await import('bcryptjs')
  return bcrypt.compare(password, hash)
}