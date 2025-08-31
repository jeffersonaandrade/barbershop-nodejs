import { FastifyInstance } from 'fastify';
import { PaymentService } from '../services/paymentService.js';
import { CreatePaymentRequest, PaymentMethod } from '../types/index.js';

const createPaymentSchema = {
  body: {
    type: 'object',
    required: ['appointmentId', 'amount', 'method'],
    properties: {
      appointmentId: { 
        type: 'number', 
        minimum: 1,
        description: 'ID do agendamento'
      },
      amount: { 
        type: 'number', 
        minimum: 0.01,
        description: 'Valor do pagamento'
      },
      method: { 
        type: 'string', 
        enum: ['CASH', 'CREDIT_CARD', 'DEBIT_CARD', 'PIX'],
        description: 'Método de pagamento'
      }
    }
  }
};

const paymentResponseSchema = {
  type: 'object',
  properties: {
    id: { type: 'number' },
    appointmentId: { type: 'number' },
    amount: { type: 'number' },
    method: { type: 'string' },
    paidAt: { type: 'string' },
    createdAt: { type: 'string' },
    updatedAt: { type: 'string' }
  }
};

export default async function paymentController(app: FastifyInstance) {
  const paymentService = new PaymentService();

  // POST /api/payments
  app.post('/', {
    schema: {
      description: 'Registrar um novo pagamento',
      tags: ['Payments'],
      summary: 'Criar pagamento',
      security: [{ bearerAuth: [] }],
      ...createPaymentSchema,
      response: {
        201: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: paymentResponseSchema
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const paymentData = request.body as CreatePaymentRequest;
      const payment = await paymentService.createPayment(paymentData);
      
      return reply.code(201).send({
        success: true,
        data: payment
      });
    } catch (error: any) {
      app.log.error('Erro ao criar pagamento:', error);
      return reply.code(400).send({
        success: false,
        message: 'Erro ao criar pagamento',
        error: error.message
      });
    }
  });

  // GET /api/payments/:id
  app.get('/:id', {
    schema: {
      description: 'Buscar pagamento por ID',
      tags: ['Payments'],
      summary: 'Buscar pagamento',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number', description: 'ID do pagamento' }
        },
        required: ['id']
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: paymentResponseSchema
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const { id } = request.params as { id: number };
      const payment = await paymentService.getPaymentById(id);
      
      if (!payment) {
        return reply.code(404).send({
          success: false,
          message: 'Pagamento não encontrado'
        });
      }
      
      return reply.code(200).send({
        success: true,
        data: payment
      });
    } catch (error: any) {
      app.log.error('Erro ao buscar pagamento:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao buscar pagamento',
        error: error.message
      });
    }
  });

  // GET /api/payments/date-range
  app.get('/date-range', {
    schema: {
      description: 'Buscar pagamentos por período',
      tags: ['Payments'],
      summary: 'Pagamentos por período',
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        required: ['startDate', 'endDate'],
        properties: {
          startDate: { type: 'string', format: 'date-time', description: 'Data inicial (ISO string)' },
          endDate: { type: 'string', format: 'date-time', description: 'Data final (ISO string)' }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: { type: 'array', items: paymentResponseSchema }
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const { startDate, endDate } = request.query as { startDate: string, endDate: string };
      const payments = await paymentService.getPaymentsByDateRange(startDate, endDate);
      
      return reply.code(200).send({
        success: true,
        data: payments
      });
    } catch (error: any) {
      app.log.error('Erro ao buscar pagamentos por período:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao buscar pagamentos por período',
        error: error.message
      });
    }
  });

  // GET /api/payments/revenue
  app.get('/revenue', {
    schema: {
      description: 'Calcular receita total por período',
      tags: ['Payments'],
      summary: 'Receita total',
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        required: ['startDate', 'endDate'],
        properties: {
          startDate: { type: 'string', format: 'date-time', description: 'Data inicial (ISO string)' },
          endDate: { type: 'string', format: 'date-time', description: 'Data final (ISO string)' }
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
                totalRevenue: { type: 'number' },
                period: {
                  type: 'object',
                  properties: {
                    startDate: { type: 'string' },
                    endDate: { type: 'string' }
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
    try {
      const { startDate, endDate } = request.query as { startDate: string, endDate: string };
      const totalRevenue = await paymentService.getTotalRevenueByDateRange(startDate, endDate);
      
      return reply.code(200).send({
        success: true,
        data: {
          totalRevenue,
          period: {
            startDate,
            endDate
          }
        }
      });
    } catch (error: any) {
      app.log.error('Erro ao calcular receita:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao calcular receita',
        error: error.message
      });
    }
  });

  // GET /api/payments/method/:method
  app.get('/method/:method', {
    schema: {
      description: 'Buscar pagamentos por método',
      tags: ['Payments'],
      summary: 'Pagamentos por método',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          method: { 
            type: 'string', 
            enum: ['CASH', 'CREDIT_CARD', 'DEBIT_CARD', 'PIX'],
            description: 'Método de pagamento'
          }
        },
        required: ['method']
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: { type: 'array', items: paymentResponseSchema }
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const { method } = request.params as { method: PaymentMethod };
      const payments = await paymentService.getPaymentsByMethod(method);
      
      return reply.code(200).send({
        success: true,
        data: payments
      });
    } catch (error: any) {
      app.log.error('Erro ao buscar pagamentos por método:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao buscar pagamentos por método',
        error: error.message
      });
    }
  });

  // GET /api/payments/appointment/:appointmentId
  app.get('/appointment/:appointmentId', {
    schema: {
      description: 'Buscar pagamento por agendamento',
      tags: ['Payments'],
      summary: 'Pagamento por agendamento',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          appointmentId: { type: 'number', description: 'ID do agendamento' }
        },
        required: ['appointmentId']
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: paymentResponseSchema
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const { appointmentId } = request.params as { appointmentId: number };
      const payment = await paymentService.getPaymentsByAppointment(appointmentId);
      
      if (!payment) {
        return reply.code(404).send({
          success: false,
          message: 'Pagamento não encontrado para este agendamento'
        });
      }
      
      return reply.code(200).send({
        success: true,
        data: payment
      });
    } catch (error: any) {
      app.log.error('Erro ao buscar pagamento por agendamento:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao buscar pagamento por agendamento',
        error: error.message
      });
    }
  });

  // GET /api/payments/revenue-by-method
  app.get('/revenue-by-method', {
    schema: {
      description: 'Receita agrupada por método de pagamento',
      tags: ['Payments'],
      summary: 'Receita por método',
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        required: ['startDate', 'endDate'],
        properties: {
          startDate: { type: 'string', format: 'date-time', description: 'Data inicial (ISO string)' },
          endDate: { type: 'string', format: 'date-time', description: 'Data final (ISO string)' }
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
                  method: { type: 'string' },
                  totalRevenue: { type: 'number' },
                  transactionCount: { type: 'number' }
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
      const { startDate, endDate } = request.query as { startDate: string, endDate: string };
      const revenueByMethod = await paymentService.getRevenueByPaymentMethod(startDate, endDate);
      
      return reply.code(200).send({
        success: true,
        data: revenueByMethod
      });
    } catch (error: any) {
      app.log.error('Erro ao buscar receita por método:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao buscar receita por método',
        error: error.message
      });
    }
  });

  // GET /api/payments/daily-revenue
  app.get('/daily-revenue', {
    schema: {
      description: 'Receita do dia',
      tags: ['Payments'],
      summary: 'Receita diária',
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        required: ['date'],
        properties: {
          date: { type: 'string', format: 'date', description: 'Data (YYYY-MM-DD)' }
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
                date: { type: 'string' },
                revenue: { type: 'number' }
              }
            }
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const { date } = request.query as { date: string };
      const revenue = await paymentService.getDailyRevenue(date);
      
      return reply.code(200).send({
        success: true,
        data: {
          date,
          revenue
        }
      });
    } catch (error: any) {
      app.log.error('Erro ao buscar receita diária:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao buscar receita diária',
        error: error.message
      });
    }
  });
}
