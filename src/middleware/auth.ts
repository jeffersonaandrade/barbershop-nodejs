import { FastifyRequest, FastifyReply } from 'fastify';
import { AuthenticatedUser } from '../types/index.js';

export async function authenticateToken(request: FastifyRequest, reply: FastifyReply) {
  try {
    // Verificar se o token existe no header Authorization
    const authHeader = request.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return reply.code(401).send({
        success: false,
        message: 'Token de acesso requerido',
        error: 'Unauthorized'
      });
    }

    // Extrair o token
    const token = authHeader.substring(7); // Remove "Bearer "

    // Verificar e decodificar o token JWT
    const decoded = await request.jwtVerify() as any;
    
    // Adicionar usuário autenticado à request
    request.user = {
      id: decoded.id,
      username: decoded.username,
      email: decoded.email,
      role: decoded.role
    } as AuthenticatedUser;

  } catch (error) {
    return reply.code(401).send({
      success: false,
      message: 'Token inválido ou expirado',
      error: 'Unauthorized'
    });
  }
}

export async function requireRole(roles: string[]) {
  return async function(request: FastifyRequest, reply: FastifyReply) {
    if (!request.user) {
      return reply.code(401).send({
        success: false,
        message: 'Usuário não autenticado',
        error: 'Unauthorized'
      });
    }

    if (!roles.includes(request.user.role)) {
      return reply.code(403).send({
        success: false,
        message: 'Acesso negado. Permissão insuficiente.',
        error: 'Forbidden'
      });
    }
  };
}

// Middleware que requer role ADMIN
export const requireAdmin = requireRole(['ADMIN']);

// Middleware que permite ADMIN ou EMPLOYEE
export const requireEmployee = requireRole(['ADMIN', 'EMPLOYEE']);


