import { FastifyInstance } from 'fastify';
import { AuthService } from '../services/authService.js';
import { LoginRequest } from '../types/index.js';

const loginSchema = {
  body: {
    type: 'object',
    required: ['username', 'password'],
    properties: {
      username: { 
        type: 'string', 
        minLength: 3, 
        maxLength: 50,
        description: 'Nome de usuário'
      },
      password: { 
        type: 'string', 
        minLength: 6, 
        maxLength: 100,
        description: 'Senha do usuário'
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'object',
          properties: {
            token: { type: 'string', description: 'Token JWT' },
            id: { type: 'number', description: 'ID do usuário' },
            username: { type: 'string', description: 'Nome de usuário' },
            email: { type: 'string', description: 'Email do usuário' },
            roles: { 
              type: 'array', 
              items: { type: 'string' },
              description: 'Roles do usuário'
            }
          }
        }
      }
    },
    400: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        error: { type: 'string' }
      }
    },
    401: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        error: { type: 'string' }
      }
    }
  }
};

export default async function authController(app: FastifyInstance) {
  const authService = new AuthService(app);

  // POST /api/auth/login
  app.post('/login', {
    schema: {
      ...loginSchema,
      description: 'Autentica um usuário e retorna um token JWT',
      tags: ['Authentication'],
      summary: 'Login de usuário'
    }
  }, async (request, reply) => {
    try {
      const loginRequest = request.body as LoginRequest;
      
      const jwtResponse = await authService.authenticateUser(loginRequest);
      
      return reply.code(200).send({
        success: true,
        data: jwtResponse
      });
      
    } catch (error: any) {
      app.log.error('Erro no login:', error);
      
      return reply.code(401).send({
        success: false,
        message: 'Falha na autenticação',
        error: error.message || 'Credenciais inválidas'
      });
    }
  });

  // POST /api/auth/validate-token
  app.post('/validate-token', {
    schema: {
      description: 'Valida se um token JWT é válido',
      tags: ['Authentication'],
      summary: 'Validar token',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                valid: { type: 'boolean' },
                user: {
                  type: 'object',
                  properties: {
                    id: { type: 'number' },
                    username: { type: 'string' },
                    email: { type: 'string' },
                    role: { type: 'string' }
                  }
                }
              }
            }
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    return reply.code(200).send({
      success: true,
      data: {
        valid: true,
        user: request.user
      }
    });
  });

  // GET /api/auth/me
  app.get('/me', {
    schema: {
      description: 'Retorna informações do usuário autenticado',
      tags: ['Authentication'],
      summary: 'Informações do usuário',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                id: { type: 'number' },
                username: { type: 'string' },
                email: { type: 'string' },
                role: { type: 'string' }
              }
            }
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    return reply.code(200).send({
      success: true,
      data: request.user
    });
  });
}


