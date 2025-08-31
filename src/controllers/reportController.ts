import { FastifyInstance } from 'fastify';
import { ReportService } from '../services/reportService.js';

export default async function reportController(app: FastifyInstance) {
  const reportService = new ReportService();

  // GET /api/reports/revenue
  app.get('/revenue', {
    schema: {
      description: 'Relatório de receita por período',
      tags: ['Reports'],
      summary: 'Relatório de receita',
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
                startDate: { type: 'string' },
                endDate: { type: 'string' },
                totalRevenue: { type: 'number' },
                totalAppointments: { type: 'number' },
                averageTicket: { type: 'number' }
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
      const report = await reportService.getRevenueReport(startDate, endDate);
      
      return reply.code(200).send({
        success: true,
        data: report
      });
    } catch (error: any) {
      app.log.error('Erro ao gerar relatório de receita:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao gerar relatório de receita',
        error: error.message
      });
    }
  });

  // GET /api/reports/popular-services
  app.get('/popular-services', {
    schema: {
      description: 'Serviços mais populares',
      tags: ['Reports'],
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
                  totalRevenue: { type: 'number' }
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
      const services = await reportService.getMostPopularServices(limit);
      
      return reply.code(200).send({
        success: true,
        data: services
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

  // GET /api/reports/client-visits/:clientId
  app.get('/client-visits/:clientId', {
    schema: {
      description: 'Contagem de visitas do cliente',
      tags: ['Reports'],
      summary: 'Visitas do cliente',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          clientId: { type: 'number', description: 'ID do cliente' }
        },
        required: ['clientId']
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                clientId: { type: 'number' },
                visitCount: { type: 'number' }
              }
            }
          }
        }
      }
    },
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    try {
      const { clientId } = request.params as { clientId: number };
      const visitCount = await reportService.getClientVisitCount(clientId);
      
      return reply.code(200).send({
        success: true,
        data: {
          clientId,
          visitCount
        }
      });
    } catch (error: any) {
      app.log.error('Erro ao buscar contagem de visitas:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao buscar contagem de visitas',
        error: error.message
      });
    }
  });

  // GET /api/reports/appointments-by-status
  app.get('/appointments-by-status', {
    schema: {
      description: 'Agendamentos agrupados por status',
      tags: ['Reports'],
      summary: 'Agendamentos por status',
      security: [{ bearerAuth: [] }],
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
                  status: { type: 'string' },
                  count: { type: 'number' }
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
      const statusData = await reportService.getAppointmentsByStatus();
      
      return reply.code(200).send({
        success: true,
        data: statusData
      });
    } catch (error: any) {
      app.log.error('Erro ao buscar agendamentos por status:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao buscar agendamentos por status',
        error: error.message
      });
    }
  });

  // GET /api/reports/monthly-revenue
  app.get('/monthly-revenue', {
    schema: {
      description: 'Receita mensal do ano',
      tags: ['Reports'],
      summary: 'Receita mensal',
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        required: ['year'],
        properties: {
          year: { type: 'number', minimum: 2020, maximum: 2030, description: 'Ano para análise' }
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
                  month: { type: 'number' },
                  monthName: { type: 'string' },
                  revenue: { type: 'number' }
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
      const { year } = request.query as { year: number };
      const monthlyData = await reportService.getMonthlyRevenue(year);
      
      return reply.code(200).send({
        success: true,
        data: monthlyData
      });
    } catch (error: any) {
      app.log.error('Erro ao buscar receita mensal:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao buscar receita mensal',
        error: error.message
      });
    }
  });

  // GET /api/reports/barber-performance
  app.get('/barber-performance', {
    schema: {
      description: 'Performance dos barbeiros',
      tags: ['Reports'],
      summary: 'Performance barbeiros',
      security: [{ bearerAuth: [] }],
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
                  barberId: { type: 'number' },
                  barberName: { type: 'string' },
                  completedAppointments: { type: 'number' },
                  totalRevenue: { type: 'number' },
                  averageTicket: { type: 'number' }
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
      const performance = await reportService.getBarberPerformance();
      
      return reply.code(200).send({
        success: true,
        data: performance
      });
    } catch (error: any) {
      app.log.error('Erro ao buscar performance dos barbeiros:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao buscar performance dos barbeiros',
        error: error.message
      });
    }
  });

  // GET /api/reports/top-clients
  app.get('/top-clients', {
    schema: {
      description: 'Clientes que mais visitam',
      tags: ['Reports'],
      summary: 'Top clientes',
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
                  clientId: { type: 'number' },
                  clientName: { type: 'string' },
                  visitCount: { type: 'number' },
                  totalSpent: { type: 'number' },
                  averageSpent: { type: 'number' }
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
      const topClients = await reportService.getTopClients(limit);
      
      return reply.code(200).send({
        success: true,
        data: topClients
      });
    } catch (error: any) {
      app.log.error('Erro ao buscar top clientes:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao buscar top clientes',
        error: error.message
      });
    }
  });

  // GET /api/reports/dashboard
  app.get('/dashboard', {
    schema: {
      description: 'Dados para dashboard administrativo',
      tags: ['Reports'],
      summary: 'Dashboard',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                monthRevenue: { type: 'number' },
                monthAppointments: { type: 'number' },
                todayAppointments: { type: 'number' },
                totalClients: { type: 'number' },
                activeBarbers: { type: 'number' },
                upcomingAppointments: { type: 'number' },
                period: {
                  type: 'object',
                  properties: {
                    month: { type: 'number' },
                    year: { type: 'number' }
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
      const dashboardData = await reportService.getDashboardData();
      
      return reply.code(200).send({
        success: true,
        data: dashboardData
      });
    } catch (error: any) {
      app.log.error('Erro ao buscar dados do dashboard:', error);
      return reply.code(500).send({
        success: false,
        message: 'Erro ao buscar dados do dashboard',
        error: error.message
      });
    }
  });
}
