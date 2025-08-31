import { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import rateLimit from '@fastify/rate-limit';
import { config } from './config.js';
// import { authenticateToken } from '../middleware/auth.js';

export async function setupPlugins(app: FastifyInstance) {
  // CORS
  await app.register(cors, {
    origin: true, // Permitir todas as origens em desenvolvimento
    credentials: true
  });

  // Rate Limiting
  await app.register(rateLimit, {
    max: 100, // máximo 100 requests
    timeWindow: '1 minute' // por minuto
  });

  // JWT
  await app.register(jwt, {
    secret: config.JWT_SECRET,
    sign: {
      expiresIn: config.JWT_EXPIRES_IN
    }
  });

  // Registrar middleware de autenticação (temporariamente desabilitado)
  // app.decorate('authenticate', authenticateToken);

  // Swagger - Documentação da API
  await app.register(swagger, {
    openapi: {
      openapi: '3.0.0',
      info: {
        title: 'Barbershop API',
        description: 'Sistema de Administração de Barbearia - API REST',
        version: '1.0.0',
        contact: {
          name: 'Barbershop Team',
          email: 'contato@barbershop.com'
        }
      },
      servers: [
        {
          url: `http://localhost:${config.PORT}`,
          description: 'Servidor de Desenvolvimento'
        }
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT'
          }
        }
      }
    }
  });

  // Swagger UI
  await app.register(swaggerUi, {
    routePrefix: '/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: false
    },
    staticCSP: true,
    transformStaticCSP: (header) => header,
    transformSpecification: (swaggerObject) => {
      return swaggerObject;
    },
    transformSpecificationClone: true
  });

  // Health check endpoint
  app.get('/health', {
    schema: {
      description: 'Health check endpoint',
      tags: ['Health'],
      response: {
        200: {
          type: 'object',
          properties: {
            status: { type: 'string' },
            timestamp: { type: 'string' },
            uptime: { type: 'number' }
          }
        }
      }
    }
  }, async () => {
    return {
      status: 'OK',
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    };
  });
}
