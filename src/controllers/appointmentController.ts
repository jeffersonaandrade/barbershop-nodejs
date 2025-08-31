import { FastifyInstance } from 'fastify';
import { AppointmentService } from '../services/appointmentService.js';
import { CreateAppointmentRequest, AppointmentStatus } from '../types/index.js';

const createAppointmentSchema = {
  body: {
    type: 'object',
    required: ['clientId', 'barberId', 'serviceId', 'appointmentTime'],
    properties: {
      clientId: { 
        type: 'number', 
        minimum: 1,
        description: 'ID do cliente'
      },
      barberId: { 
        type: 'number', 
        minimum: 1,
        description: 'ID do barbeiro'
      },
      serviceId: { 
        type: 'number', 
        minimum: 1,
        description: 'ID do serviço'
      },
      appointmentTime: { 
        type: 'string', 
        format: 'date-time',
        description: 'Data e hora do agendamento (ISO string)'
      },
      notes: { 
        type: 'string', 
        maxLength: 500,
        description: 'Observações do agendamento'
      }
    }
  }
};

const appointmentResponseSchema = {
  type: 'object',
  properties: {
    id: { type: 'number' },
    appointmentTime: { type: 'string' },
    status: { type: 'string' },
    notes: { type: 'string' },
    createdAt: { type: 'string' },
    updatedAt: { type: 'string' },
    client: {
      type: 'object',
      properties: {
        id: { type: 'number' },
        fullName: { type: 'string' },
        phone: { type: 'string' },
        email: { type: 'string' }
      }
    },
    barber: {
      type: 'object',
      properties: {
        id: { type: 'number' },
        fullName: { type: 'string' },
        specialties: { type: 'array', items: { type: 'string' } }
      }
    },
    service: {
      type: 'object',
      properties: {
        id: { type: 'number' },
        name: { type: 'string' },
        price: { type: 'number' },
        durationMinutes: { type: 'number' }
      }
    },
    payment: {
      type: 'object',
      nullable: true,
      properties: {
        id: { type: 'number' },
        amount: { type: 'number' },
        method: { type: 'string' },
        paidAt: { type: 'string' }
      }
    }
  }
};

export default async function appointmentController(app: FastifyInstance) {
  const appointmentService = new AppointmentService();

  // POST /api/appointments
  app.post('/', {
    schema: {
      description: 'Criar um novo agendamento',
      tags: ['Appointments'],
      summary: 'Criar agendamento',
      security: [{ bearerAuth: [] }],
      ...createAppointmentSchema,
      response: {
        201: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: appointmentResponseSchema
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const appointmentData = request.body as CreateAppointmentRequest;
      const appointment = await appointmentService.createAppointment(appointmentData);
      
      return reply.code(201).send({
        success: true,
        data: appointment
      });
    } catch (error: any) {
      app.log.error('Erro ao criar agendamento:', error);
      return reply.code(400).send({
        success: false,
        message: 'Erro ao criar agendamento',
        error: error.message
      });
    }
  });

  // GET /api/appointments
  app.get('/', {
    schema: {
      description: 'Listar agendamentos com filtros e paginação',
      tags: ['Appointments'],
      summary: 'Listar agendamentos',
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', minimum: 1, default: 1 },
          pageSize: { type: 'number', minimum: 1, maximum: 100, default: 10 },
          status: { 
            type: 'string', 
            enum: ['SCHEDULED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW'],
            description: 'Filtrar por status'
          },
          barberId: { type: 'number', description: 'Filtrar por barbeiro' },
          clientId: { type: 'number', description: 'Filtrar por cliente' },
          date: { type: 'string', format: 'date', description: 'Filtrar por data (YYYY-MM-DD)' }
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
                data: { type: 'array', items: appointmentResponseSchema },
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
        status, 
        barberId, 
        clientId, 
        date 
      } = request.query as any;
      
      const appointments = await appointmentService.getAllAppointments(
        page, 
        pageSize, 
        status as AppointmentStatus, 
        barberId, 
        clientId, 
        date
      );
      
      return reply.code(200).send({
        success: true,
        data: appointments
      });
    } catch (error: any) {
      app.log.error('Erro ao listar agendamentos:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao listar agendamentos',
        error: error.message
      });
    }
  });

  // GET /api/appointments/:id
  app.get('/:id', {
    schema: {
      description: 'Buscar agendamento por ID',
      tags: ['Appointments'],
      summary: 'Buscar agendamento',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number', description: 'ID do agendamento' }
        },
        required: ['id']
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: appointmentResponseSchema
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const { id } = request.params as { id: number };
      const appointment = await appointmentService.getAppointmentById(id);
      
      if (!appointment) {
        return reply.code(404).send({
          success: false,
          message: 'Agendamento não encontrado'
        });
      }
      
      return reply.code(200).send({
        success: true,
        data: appointment
      });
    } catch (error: any) {
      app.log.error('Erro ao buscar agendamento:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao buscar agendamento',
        error: error.message
      });
    }
  });

  // PUT /api/appointments/:id
  app.put('/:id', {
    schema: {
      description: 'Atualizar agendamento',
      tags: ['Appointments'],
      summary: 'Atualizar agendamento',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number', description: 'ID do agendamento' }
        },
        required: ['id']
      },
      body: {
        type: 'object',
        properties: {
          clientId: { type: 'number', minimum: 1 },
          barberId: { type: 'number', minimum: 1 },
          serviceId: { type: 'number', minimum: 1 },
          appointmentTime: { type: 'string', format: 'date-time' },
          notes: { type: 'string', maxLength: 500 }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: appointmentResponseSchema
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const { id } = request.params as { id: number };
      const updateData = request.body as Partial<CreateAppointmentRequest>;
      
      const appointment = await appointmentService.updateAppointment(id, updateData);
      
      if (!appointment) {
        return reply.code(404).send({
          success: false,
          message: 'Agendamento não encontrado'
        });
      }
      
      return reply.code(200).send({
        success: true,
        data: appointment
      });
    } catch (error: any) {
      app.log.error('Erro ao atualizar agendamento:', error);
      return reply.code(400).send({
        success: false,
        message: 'Erro ao atualizar agendamento',
        error: error.message
      });
    }
  });

  // PATCH /api/appointments/:id/status
  app.patch('/:id/status', {
    schema: {
      description: 'Atualizar status do agendamento',
      tags: ['Appointments'],
      summary: 'Atualizar status',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number', description: 'ID do agendamento' }
        },
        required: ['id']
      },
      body: {
        type: 'object',
        required: ['status'],
        properties: {
          status: { 
            type: 'string', 
            enum: ['SCHEDULED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW'],
            description: 'Novo status do agendamento'
          }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: appointmentResponseSchema
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const { id } = request.params as { id: number };
      const { status } = request.body as { status: AppointmentStatus };
      
      const appointment = await appointmentService.updateAppointmentStatus(id, status);
      
      if (!appointment) {
        return reply.code(404).send({
          success: false,
          message: 'Agendamento não encontrado'
        });
      }
      
      return reply.code(200).send({
        success: true,
        data: appointment
      });
    } catch (error: any) {
      app.log.error('Erro ao atualizar status do agendamento:', error);
      return reply.code(400).send({
        success: false,
        message: 'Erro ao atualizar status do agendamento',
        error: error.message
      });
    }
  });

  // DELETE /api/appointments/:id
  app.delete('/:id', {
    schema: {
      description: 'Excluir ou cancelar agendamento',
      tags: ['Appointments'],
      summary: 'Excluir agendamento',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number', description: 'ID do agendamento' }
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
      const deleted = await appointmentService.deleteAppointment(id);
      
      if (!deleted) {
        return reply.code(400).send({
          success: false,
          message: 'Não foi possível excluir o agendamento'
        });
      }
      
      return reply.code(200).send({
        success: true,
        message: 'Agendamento processado com sucesso'
      });
    } catch (error: any) {
      app.log.error('Erro ao excluir agendamento:', error);
      return reply.code(400).send({
        success: false,
        message: 'Erro ao excluir agendamento',
        error: error.message
      });
    }
  });

  // GET /api/appointments/today
  app.get('/today', {
    schema: {
      description: 'Listar agendamentos do dia atual',
      tags: ['Appointments'],
      summary: 'Agendamentos de hoje',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: { type: 'array', items: appointmentResponseSchema }
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const appointments = await appointmentService.getTodayAppointments();
      
      return reply.code(200).send({
        success: true,
        data: appointments
      });
    } catch (error: any) {
      app.log.error('Erro ao buscar agendamentos de hoje:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao buscar agendamentos de hoje',
        error: error.message
      });
    }
  });

  // GET /api/appointments/upcoming
  app.get('/upcoming', {
    schema: {
      description: 'Listar próximos agendamentos',
      tags: ['Appointments'],
      summary: 'Próximos agendamentos',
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
            data: { type: 'array', items: appointmentResponseSchema }
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const { limit = 10 } = request.query as { limit?: number };
      const appointments = await appointmentService.getUpcomingAppointments(limit);
      
      return reply.code(200).send({
        success: true,
        data: appointments
      });
    } catch (error: any) {
      app.log.error('Erro ao buscar próximos agendamentos:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao buscar próximos agendamentos',
        error: error.message
      });
    }
  });

  // GET /api/appointments/range
  app.get('/range', {
    schema: {
      description: 'Listar agendamentos por período',
      tags: ['Appointments'],
      summary: 'Agendamentos por período',
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        required: ['startDate', 'endDate'],
        properties: {
          startDate: { type: 'string', format: 'date', description: 'Data inicial (YYYY-MM-DD)' },
          endDate: { type: 'string', format: 'date', description: 'Data final (YYYY-MM-DD)' }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: { type: 'array', items: appointmentResponseSchema }
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const { startDate, endDate } = request.query as { startDate: string, endDate: string };
      const appointments = await appointmentService.getAppointmentsByDateRange(startDate, endDate);
      
      return reply.code(200).send({
        success: true,
        data: appointments
      });
    } catch (error: any) {
      app.log.error('Erro ao buscar agendamentos por período:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao buscar agendamentos por período',
        error: error.message
      });
    }
  });
}


