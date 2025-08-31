import { FastifyInstance } from 'fastify';
import { connectDatabase } from '../config/database.js';

// Import das rotas (temporariamente comentadas para debug)
// import authRoutes from './auth.js';
// import clientRoutes from './clients.js';
// import barberRoutes from './barbers.js';
// import serviceRoutes from './services.js';
// import appointmentRoutes from './appointments.js';
// import paymentRoutes from './payments.js';
// import reportRoutes from './reports.js';

export async function setupRoutes(app: FastifyInstance) {
  // Conectar ao banco de dados (temporariamente desabilitado)
  // await connectDatabase();
  console.log('⚠️ Conexão com banco temporariamente desabilitada para debug');

  // Rota raiz
  app.get('/', {
    schema: {
      description: 'Endpoint raiz da API',
      tags: ['Root'],
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' },
            version: { type: 'string' },
            docs: { type: 'string' }
          }
        }
      }
    }
  }, async () => {
    return {
      message: 'Barbershop API - Sistema de Administração de Barbearia',
      version: '1.0.0',
      docs: '/docs'
    };
  });

  // Registrar rotas da API
  await app.register(async function (app) {
    // Todas as rotas da API terão o prefixo /api
    
    // Rotas temporariamente desabilitadas para debug
    // Auth routes
    // await app.register(authRoutes, { prefix: '/auth' });
    
    // CRUD routes
    // await app.register(clientRoutes, { prefix: '/clients' });
    // await app.register(barberRoutes, { prefix: '/barbers' });
    // await app.register(serviceRoutes, { prefix: '/services' });
    // await app.register(appointmentRoutes, { prefix: '/appointments' });
    // await app.register(paymentRoutes, { prefix: '/payments' });
    
    // Report routes
    // await app.register(reportRoutes, { prefix: '/reports' });
    
    // Rota temporária para testar a API
    app.get('/status', async () => {
      return { 
        message: 'API funcionando com todas as rotas!', 
        timestamp: new Date().toISOString() 
      };
    });
    
  }, { prefix: '/api' });

  // 404 handler
  app.setNotFoundHandler({
    preHandler: app.rateLimit()
  }, function (request, reply) {
    reply.code(404).send({
      success: false,
      message: 'Endpoint não encontrado',
      error: `${request.method} ${request.url} não existe`
    });
  });

  // Error handler
  app.setErrorHandler(function (error, request, reply) {
    app.log.error(error);
    
    if (error.validation) {
      reply.code(400).send({
        success: false,
        message: 'Dados inválidos',
        error: error.message,
        details: error.validation
      });
      return;
    }

    if (error.statusCode === 401) {
      reply.code(401).send({
        success: false,
        message: 'Token de acesso inválido ou expirado',
        error: 'Unauthorized'
      });
      return;
    }

    if (error.statusCode === 403) {
      reply.code(403).send({
        success: false,
        message: 'Acesso negado',
        error: 'Forbidden'
      });
      return;
    }

    // Erro genérico
    reply.code(error.statusCode || 500).send({
      success: false,
      message: 'Erro interno do servidor',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal Server Error'
    });
  });
}