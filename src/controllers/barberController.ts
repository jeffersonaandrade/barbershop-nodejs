import { FastifyInstance } from 'fastify';
import { BarberService } from '../services/barberService.js';
import { CreateBarberRequest } from '../types/index.js';

const createBarberSchema = {
  body: {
    type: 'object',
    required: ['fullName', 'startTime', 'endTime', 'specialties'],
    properties: {
      fullName: { 
        type: 'string', 
        minLength: 2, 
        maxLength: 100,
        description: 'Nome completo do barbeiro'
      },
      startTime: { 
        type: 'string', 
        pattern: '^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$',
        description: 'Horário de início (HH:mm)'
      },
      endTime: { 
        type: 'string', 
        pattern: '^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$',
        description: 'Horário de término (HH:mm)'
      },
      specialties: { 
        type: 'array',
        items: { type: 'string' },
        minItems: 1,
        description: 'Especialidades do barbeiro'
      }
    }
  }
};

const barberResponseSchema = {
  type: 'object',
  properties: {
    id: { type: 'number' },
    fullName: { type: 'string' },
    startTime: { type: 'string' },
    endTime: { type: 'string' },
    specialties: { type: 'array', items: { type: 'string' } },
    active: { type: 'boolean' },
    createdAt: { type: 'string' },
    updatedAt: { type: 'string' }
  }
};

export default async function barberController(app: FastifyInstance) {
  const barberService = new BarberService();

  // POST /api/barbers
  app.post('/', {
    schema: {
      description: 'Criar um novo barbeiro',
      tags: ['Barbers'],
      summary: 'Criar barbeiro',
      security: [{ bearerAuth: [] }],
      ...createBarberSchema,
      response: {
        201: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: barberResponseSchema
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const barberData = request.body as CreateBarberRequest;
      
      // Validar horários
      if (barberData.startTime >= barberData.endTime) {
        return reply.code(400).send({
          success: false,
          message: 'Horário de início deve ser anterior ao horário de término'
        });
      }

      const barber = await barberService.createBarber(barberData);
      
      return reply.code(201).send({
        success: true,
        data: barber
      });
    } catch (error: any) {
      app.log.error('Erro ao criar barbeiro:', error);
      return reply.code(400).send({
        success: false,
        message: 'Erro ao criar barbeiro',
        error: error.message
      });
    }
  });

  // GET /api/barbers
  app.get('/', {
    schema: {
      description: 'Listar todos os barbeiros ativos com paginação',
      tags: ['Barbers'],
      summary: 'Listar barbeiros',
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', minimum: 1, default: 1 },
          pageSize: { type: 'number', minimum: 1, maximum: 100, default: 10 },
          search: { type: 'string', description: 'Buscar por nome ou especialidade' }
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
                data: { type: 'array', items: barberResponseSchema },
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
      
      let barbers;
      if (search) {
        const searchResults = await barberService.searchBarbers(search);
        barbers = {
          data: searchResults,
          total: searchResults.length,
          page: 1,
          pageSize: searchResults.length,
          totalPages: 1
        };
      } else {
        barbers = await barberService.getAllBarbers(page, pageSize);
      }
      
      return reply.code(200).send({
        success: true,
        data: barbers
      });
    } catch (error: any) {
      app.log.error('Erro ao listar barbeiros:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao listar barbeiros',
        error: error.message
      });
    }
  });

  // GET /api/barbers/:id
  app.get('/:id', {
    schema: {
      description: 'Buscar barbeiro por ID',
      tags: ['Barbers'],
      summary: 'Buscar barbeiro',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number', description: 'ID do barbeiro' }
        },
        required: ['id']
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: barberResponseSchema
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const { id } = request.params as { id: number };
      const barber = await barberService.getBarberById(id);
      
      if (!barber) {
        return reply.code(404).send({
          success: false,
          message: 'Barbeiro não encontrado'
        });
      }
      
      return reply.code(200).send({
        success: true,
        data: barber
      });
    } catch (error: any) {
      app.log.error('Erro ao buscar barbeiro:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao buscar barbeiro',
        error: error.message
      });
    }
  });

  // PUT /api/barbers/:id
  app.put('/:id', {
    schema: {
      description: 'Atualizar barbeiro',
      tags: ['Barbers'],
      summary: 'Atualizar barbeiro',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number', description: 'ID do barbeiro' }
        },
        required: ['id']
      },
      body: {
        type: 'object',
        properties: {
          fullName: { type: 'string', minLength: 2, maxLength: 100 },
          startTime: { type: 'string', pattern: '^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$' },
          endTime: { type: 'string', pattern: '^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$' },
          specialties: { type: 'array', items: { type: 'string' }, minItems: 1 }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: barberResponseSchema
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const { id } = request.params as { id: number };
      const updateData = request.body as Partial<CreateBarberRequest>;
      
      // Validar horários se fornecidos
      if (updateData.startTime && updateData.endTime && updateData.startTime >= updateData.endTime) {
        return reply.code(400).send({
          success: false,
          message: 'Horário de início deve ser anterior ao horário de término'
        });
      }
      
      const barber = await barberService.updateBarber(id, updateData);
      
      if (!barber) {
        return reply.code(404).send({
          success: false,
          message: 'Barbeiro não encontrado'
        });
      }
      
      return reply.code(200).send({
        success: true,
        data: barber
      });
    } catch (error: any) {
      app.log.error('Erro ao atualizar barbeiro:', error);
      return reply.code(400).send({
        success: false,
        message: 'Erro ao atualizar barbeiro',
        error: error.message
      });
    }
  });

  // DELETE /api/barbers/:id
  app.delete('/:id', {
    schema: {
      description: 'Desativar barbeiro (soft delete)',
      tags: ['Barbers'],
      summary: 'Desativar barbeiro',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number', description: 'ID do barbeiro' }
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
      const deleted = await barberService.deleteBarber(id);
      
      if (!deleted) {
        return reply.code(400).send({
          success: false,
          message: 'Não foi possível desativar o barbeiro'
        });
      }
      
      return reply.code(200).send({
        success: true,
        message: 'Barbeiro desativado com sucesso'
      });
    } catch (error: any) {
      app.log.error('Erro ao desativar barbeiro:', error);
      return reply.code(400).send({
        success: false,
        message: 'Erro ao desativar barbeiro',
        error: error.message
      });
    }
  });

  // GET /api/barbers/:id/schedule
  app.get('/:id/schedule', {
    schema: {
      description: 'Buscar agenda do barbeiro por data',
      tags: ['Barbers'],
      summary: 'Agenda do barbeiro',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number', description: 'ID do barbeiro' }
        },
        required: ['id']
      },
      querystring: {
        type: 'object',
        properties: {
          date: { type: 'string', format: 'date', description: 'Data (YYYY-MM-DD)' }
        },
        required: ['date']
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
                  id: { type: 'number' },
                  appointmentTime: { type: 'string' },
                  status: { type: 'string' },
                  client: { type: 'string' },
                  service: { type: 'string' },
                  duration: { type: 'number' },
                  notes: { type: 'string' }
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
      const { id } = request.params as { id: number };
      const { date } = request.query as { date: string };
      
      const schedule = await barberService.getBarberSchedule(id, date);
      
      return reply.code(200).send({
        success: true,
        data: schedule
      });
    } catch (error: any) {
      app.log.error('Erro ao buscar agenda do barbeiro:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao buscar agenda do barbeiro',
        error: error.message
      });
    }
  });

  // GET /api/barbers/specialty/:specialty
  app.get('/specialty/:specialty', {
    schema: {
      description: 'Buscar barbeiros por especialidade',
      tags: ['Barbers'],
      summary: 'Barbeiros por especialidade',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          specialty: { type: 'string', description: 'Nome da especialidade' }
        },
        required: ['specialty']
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: { type: 'array', items: barberResponseSchema }
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const { specialty } = request.params as { specialty: string };
      const barbers = await barberService.getBarbersBySpecialty(specialty);
      
      return reply.code(200).send({
        success: true,
        data: barbers
      });
    } catch (error: any) {
      app.log.error('Erro ao buscar barbeiros por especialidade:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao buscar barbeiros por especialidade',
        error: error.message
      });
    }
  });

  // GET /api/barbers/available
  app.get('/available', {
    schema: {
      description: 'Buscar barbeiros disponíveis para um horário',
      tags: ['Barbers'],
      summary: 'Barbeiros disponíveis',
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        properties: {
          datetime: { type: 'string', description: 'Data e hora (ISO string)' },
          serviceId: { type: 'number', description: 'ID do serviço' }
        },
        required: ['datetime', 'serviceId']
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: { type: 'array', items: barberResponseSchema }
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const { datetime, serviceId } = request.query as { datetime: string, serviceId: number };
      
      const date = new Date(datetime);
      const availableBarbers = await barberService.getAvailableBarbers(date, serviceId);
      
      return reply.code(200).send({
        success: true,
        data: availableBarbers
      });
    } catch (error: any) {
      app.log.error('Erro ao buscar barbeiros disponíveis:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao buscar barbeiros disponíveis',
        error: error.message
      });
    }
  });
}


