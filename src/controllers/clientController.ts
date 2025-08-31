import { FastifyInstance } from 'fastify';
import { ClientService } from '../services/clientService.js';
import { CreateClientRequest } from '../types/index.js';

const createClientSchema = {
  body: {
    type: 'object',
    required: ['fullName'],
    properties: {
      fullName: { 
        type: 'string', 
        minLength: 2, 
        maxLength: 100,
        description: 'Nome completo do cliente'
      },
      phone: { 
        type: 'string', 
        maxLength: 20,
        description: 'Telefone do cliente'
      },
      email: { 
        type: 'string', 
        format: 'email',
        description: 'Email do cliente'
      },
      birthDate: { 
        type: 'string', 
        format: 'date',
        description: 'Data de nascimento (YYYY-MM-DD)'
      }
    }
  }
};

const clientResponseSchema = {
  type: 'object',
  properties: {
    id: { type: 'number' },
    fullName: { type: 'string' },
    phone: { type: 'string' },
    email: { type: 'string' },
    birthDate: { type: 'string' },
    createdAt: { type: 'string' },
    updatedAt: { type: 'string' }
  }
};

export default async function clientController(app: FastifyInstance) {
  const clientService = new ClientService();

  // POST /api/clients
  app.post('/', {
    schema: {
      description: 'Criar um novo cliente',
      tags: ['Clients'],
      summary: 'Criar cliente',
      security: [{ bearerAuth: [] }],
      ...createClientSchema,
      response: {
        201: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: clientResponseSchema
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const clientData = request.body as CreateClientRequest;
      const client = await clientService.createClient(clientData);
      
      return reply.code(201).send({
        success: true,
        data: client
      });
    } catch (error: any) {
      app.log.error('Erro ao criar cliente:', error);
      return reply.code(400).send({
        success: false,
        message: 'Erro ao criar cliente',
        error: error.message
      });
    }
  });

  // GET /api/clients
  app.get('/', {
    schema: {
      description: 'Listar todos os clientes com paginação',
      tags: ['Clients'],
      summary: 'Listar clientes',
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', minimum: 1, default: 1 },
          pageSize: { type: 'number', minimum: 1, maximum: 100, default: 10 },
          search: { type: 'string', description: 'Buscar por nome, email ou telefone' }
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
                data: { type: 'array', items: clientResponseSchema },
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
      const { page = 1, pageSize = 10, search } = request.query as any;
      
      let clients;
      if (search) {
        const searchResults = await clientService.searchClients(search);
        clients = {
          data: searchResults,
          total: searchResults.length,
          page: 1,
          pageSize: searchResults.length,
          totalPages: 1
        };
      } else {
        clients = await clientService.getAllClients(page, pageSize);
      }
      
      return reply.code(200).send({
        success: true,
        data: clients
      });
    } catch (error: any) {
      app.log.error('Erro ao listar clientes:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao listar clientes',
        error: error.message
      });
    }
  });

  // GET /api/clients/:id
  app.get('/:id', {
    schema: {
      description: 'Buscar cliente por ID',
      tags: ['Clients'],
      summary: 'Buscar cliente',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number', description: 'ID do cliente' }
        },
        required: ['id']
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: clientResponseSchema
          }
        },
        404: {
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
      const client = await clientService.getClientById(id);
      
      if (!client) {
        return reply.code(404).send({
          success: false,
          message: 'Cliente não encontrado'
        });
      }
      
      return reply.code(200).send({
        success: true,
        data: client
      });
    } catch (error: any) {
      app.log.error('Erro ao buscar cliente:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao buscar cliente',
        error: error.message
      });
    }
  });

  // PUT /api/clients/:id
  app.put('/:id', {
    schema: {
      description: 'Atualizar cliente',
      tags: ['Clients'],
      summary: 'Atualizar cliente',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number', description: 'ID do cliente' }
        },
        required: ['id']
      },
      body: {
        type: 'object',
        properties: {
          fullName: { type: 'string', minLength: 2, maxLength: 100 },
          phone: { type: 'string', maxLength: 20 },
          email: { type: 'string', format: 'email' },
          birthDate: { type: 'string', format: 'date' }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: clientResponseSchema
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const { id } = request.params as { id: number };
      const updateData = request.body as Partial<CreateClientRequest>;
      
      const client = await clientService.updateClient(id, updateData);
      
      if (!client) {
        return reply.code(404).send({
          success: false,
          message: 'Cliente não encontrado'
        });
      }
      
      return reply.code(200).send({
        success: true,
        data: client
      });
    } catch (error: any) {
      app.log.error('Erro ao atualizar cliente:', error);
      return reply.code(400).send({
        success: false,
        message: 'Erro ao atualizar cliente',
        error: error.message
      });
    }
  });

  // DELETE /api/clients/:id
  app.delete('/:id', {
    schema: {
      description: 'Excluir cliente',
      tags: ['Clients'],
      summary: 'Excluir cliente',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number', description: 'ID do cliente' }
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
      const deleted = await clientService.deleteClient(id);
      
      if (!deleted) {
        return reply.code(400).send({
          success: false,
          message: 'Não foi possível excluir o cliente'
        });
      }
      
      return reply.code(200).send({
        success: true,
        message: 'Cliente excluído com sucesso'
      });
    } catch (error: any) {
      app.log.error('Erro ao excluir cliente:', error);
      return reply.code(400).send({
        success: false,
        message: 'Erro ao excluir cliente',
        error: error.message
      });
    }
  });
}


