import { FastifyInstance } from 'fastify';
import { ServiceManagementService } from '../services/serviceManagementService.js';
import { CreateServiceRequest } from '../types/index.js';

const createServiceSchema = {
  body: {
    type: 'object',
    required: ['name', 'price', 'durationMinutes'],
    properties: {
      name: { 
        type: 'string', 
        minLength: 2, 
        maxLength: 100,
        description: 'Nome do serviço'
      },
      description: { 
        type: 'string', 
        maxLength: 500,
        description: 'Descrição do serviço'
      },
      price: { 
        type: 'number', 
        minimum: 0.01,
        description: 'Preço do serviço'
      },
      durationMinutes: { 
        type: 'number', 
        minimum: 5,
        maximum: 480,
        description: 'Duração em minutos'
      }
    }
  }
};

const serviceResponseSchema = {
  type: 'object',
  properties: {
    id: { type: 'number' },
    name: { type: 'string' },
    description: { type: 'string' },
    price: { type: 'number' },
    durationMinutes: { type: 'number' },
    active: { type: 'boolean' },
    createdAt: { type: 'string' },
    updatedAt: { type: 'string' }
  }
};

export default async function serviceController(app: FastifyInstance) {
  const serviceManagementService = new ServiceManagementService();

  // POST /api/services
  app.post('/', {
    schema: {
      description: 'Criar um novo serviço',
      tags: ['Services'],
      summary: 'Criar serviço',
      security: [{ bearerAuth: [] }],
      ...createServiceSchema,
      response: {
        201: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: serviceResponseSchema
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const serviceData = request.body as CreateServiceRequest;
      const service = await serviceManagementService.createService(serviceData);
      
      return reply.code(201).send({
        success: true,
        data: service
      });
    } catch (error: any) {
      app.log.error('Erro ao criar serviço:', error);
      return reply.code(400).send({
        success: false,
        message: 'Erro ao criar serviço',
        error: error.message
      });
    }
  });

  // GET /api/services
  app.get('/', {
    schema: {
      description: 'Listar todos os serviços com paginação',
      tags: ['Services'],
      summary: 'Listar serviços',
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', minimum: 1, default: 1 },
          pageSize: { type: 'number', minimum: 1, maximum: 100, default: 10 },
          search: { type: 'string', description: 'Buscar por nome ou descrição' },
          includeInactive: { type: 'boolean', default: false, description: 'Incluir serviços inativos' },
          minPrice: { type: 'number', minimum: 0, description: 'Preço mínimo' },
          maxPrice: { type: 'number', minimum: 0, description: 'Preço máximo' },
          maxDuration: { type: 'number', minimum: 5, description: 'Duração máxima em minutos' }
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
                data: { type: 'array', items: serviceResponseSchema },
                total: { type: 'number' },
                page: { type: 'number' },
                pageSize: { type: 'number' },
                totalPages: { type: 'number' }
              }
            }
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const { 
        page = 1, 
        pageSize = 10, 
        search, 
        includeInactive = false,
        minPrice,
        maxPrice,
        maxDuration
      } = request.query as any;
      
      let services;

      if (search) {
        const searchResults = await serviceManagementService.searchServices(search);
        services = {
          data: searchResults,
          total: searchResults.length,
          page: 1,
          pageSize: searchResults.length,
          totalPages: 1
        };
      } else if (minPrice !== undefined && maxPrice !== undefined) {
        const priceResults = await serviceManagementService.getServicesByPriceRange(minPrice, maxPrice);
        services = {
          data: priceResults,
          total: priceResults.length,
          page: 1,
          pageSize: priceResults.length,
          totalPages: 1
        };
      } else if (maxDuration !== undefined) {
        const durationResults = await serviceManagementService.getServicesByDuration(maxDuration);
        services = {
          data: durationResults,
          total: durationResults.length,
          page: 1,
          pageSize: durationResults.length,
          totalPages: 1
        };
      } else {
        services = await serviceManagementService.getAllServices(page, pageSize, includeInactive);
      }
      
      return reply.code(200).send({
        success: true,
        data: services
      });
    } catch (error: any) {
      app.log.error('Erro ao listar serviços:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao listar serviços',
        error: error.message
      });
    }
  });

  // GET /api/services/:id
  app.get('/:id', {
    schema: {
      description: 'Buscar serviço por ID',
      tags: ['Services'],
      summary: 'Buscar serviço',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number', description: 'ID do serviço' }
        },
        required: ['id']
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: serviceResponseSchema
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const { id } = request.params as { id: number };
      const service = await serviceManagementService.getServiceById(id);
      
      if (!service) {
        return reply.code(404).send({
          success: false,
          message: 'Serviço não encontrado'
        });
      }
      
      return reply.code(200).send({
        success: true,
        data: service
      });
    } catch (error: any) {
      app.log.error('Erro ao buscar serviço:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao buscar serviço',
        error: error.message
      });
    }
  });

  // PUT /api/services/:id
  app.put('/:id', {
    schema: {
      description: 'Atualizar serviço',
      tags: ['Services'],
      summary: 'Atualizar serviço',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number', description: 'ID do serviço' }
        },
        required: ['id']
      },
      body: {
        type: 'object',
        properties: {
          name: { type: 'string', minLength: 2, maxLength: 100 },
          description: { type: 'string', maxLength: 500 },
          price: { type: 'number', minimum: 0.01 },
          durationMinutes: { type: 'number', minimum: 5, maximum: 480 }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: serviceResponseSchema
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const { id } = request.params as { id: number };
      const updateData = request.body as Partial<CreateServiceRequest>;
      
      const service = await serviceManagementService.updateService(id, updateData);
      
      if (!service) {
        return reply.code(404).send({
          success: false,
          message: 'Serviço não encontrado'
        });
      }
      
      return reply.code(200).send({
        success: true,
        data: service
      });
    } catch (error: any) {
      app.log.error('Erro ao atualizar serviço:', error);
      return reply.code(400).send({
        success: false,
        message: 'Erro ao atualizar serviço',
        error: error.message
      });
    }
  });

  // DELETE /api/services/:id
  app.delete('/:id', {
    schema: {
      description: 'Excluir ou desativar serviço',
      tags: ['Services'],
      summary: 'Excluir serviço',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number', description: 'ID do serviço' }
        },
        required: ['id']
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' }
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const { id } = request.params as { id: number };
      const deleted = await serviceManagementService.deleteService(id);
      
      if (!deleted) {
        return reply.code(400).send({
          success: false,
          message: 'Não foi possível excluir o serviço'
        });
      }
      
      return reply.code(200).send({
        success: true,
        message: 'Serviço processado com sucesso'
      });
    } catch (error: any) {
      app.log.error('Erro ao excluir serviço:', error);
      return reply.code(400).send({
        success: false,
        message: 'Erro ao excluir serviço',
        error: error.message
      });
    }
  });

  // PATCH /api/services/:id/toggle-status
  app.patch('/:id/toggle-status', {
    schema: {
      description: 'Ativar/desativar serviço',
      tags: ['Services'],
      summary: 'Toggle status do serviço',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number', description: 'ID do serviço' }
        },
        required: ['id']
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: serviceResponseSchema
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const { id } = request.params as { id: number };
      const service = await serviceManagementService.toggleServiceStatus(id);
      
      if (!service) {
        return reply.code(404).send({
          success: false,
          message: 'Serviço não encontrado'
        });
      }
      
      return reply.code(200).send({
        success: true,
        data: service
      });
    } catch (error: any) {
      app.log.error('Erro ao alterar status do serviço:', error);
      return reply.code(400).send({
        success: false,
        message: 'Erro ao alterar status do serviço',
        error: error.message
      });
    }
  });

  // GET /api/services/popular
  app.get('/popular', {
    schema: {
      description: 'Listar serviços mais populares',
      tags: ['Services'],
      summary: 'Serviços populares',
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        properties: {
          limit: { type: 'number', minimum: 1, maximum: 50, default: 10 }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  serviceId: { type: 'number' },
                  serviceName: { type: 'string' },
                  count: { type: 'number' },
                  price: { type: 'number' }
                }
              }
            }
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const { limit = 10 } = request.query as { limit?: number };
      const popularServices = await serviceManagementService.getMostPopularServices(limit);
      
      return reply.code(200).send({
        success: true,
        data: popularServices
      });
    } catch (error: any) {
      app.log.error('Erro ao buscar serviços populares:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao buscar serviços populares',
        error: error.message
      });
    }
  });
}


