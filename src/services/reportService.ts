import { prisma } from '../config/database';
import { RevenueReportResponse, MostPopularServiceResponse } from '../types';

export class ReportService {

  async getRevenueReport(startDate: string, endDate: string): Promise<RevenueReportResponse> {
    const start = new Date(startDate);
    const end = new Date(endDate);

    // Calcular receita total
    const totalRevenueResult = await prisma.payment.aggregate({
      where: {
        paidAt: {
          gte: start,
          lte: end
        }
      },
      _sum: {
        amount: true
      }
    });

    // Contar total de agendamentos
    const totalAppointmentsResult = await prisma.appointment.count({
      where: {
        createdAt: {
          gte: start,
          lte: end
        },
        status: { in: ['COMPLETED'] }
      }
    });

    const totalRevenue = Number(totalRevenueResult._sum.amount) || 0;
    const totalAppointments = totalAppointmentsResult;
    const averageTicket = totalAppointments > 0 ? totalRevenue / totalAppointments : 0;

    return {
      startDate: startDate,
      endDate: endDate,
      totalRevenue,
      totalAppointments,
      averageTicket: Number(averageTicket.toFixed(2))
    };
  }

  async getMostPopularServices(limit: number = 10): Promise<MostPopularServiceResponse[]> {
    const popularServices = await prisma.appointment.groupBy({
      by: ['serviceId'],
      _count: {
        serviceId: true
      },
      orderBy: {
        _count: {
          serviceId: 'desc'
        }
      },
      take: limit
    });

    const servicesWithDetails = await Promise.all(
      popularServices.map(async (item) => {
        const service = await prisma.service.findUnique({
          where: { id: item.serviceId }
        });

        // Calcular receita total para este serviço
        const revenueResult = await prisma.payment.aggregate({
          where: {
            appointment: {
              serviceId: item.serviceId
            }
          },
          _sum: {
            amount: true
          }
        });

        return {
          serviceId: Number(item.serviceId),
          serviceName: service?.name || 'Serviço não encontrado',
          count: item._count.serviceId,
          totalRevenue: Number(revenueResult._sum.amount) || 0
        };
      })
    );

    return servicesWithDetails;
  }

  async getClientVisitCount(clientId: number): Promise<number> {
    const visitCount = await prisma.appointment.count({
      where: {
        clientId: BigInt(clientId),
        status: 'COMPLETED'
      }
    });

    return visitCount;
  }

  async getAppointmentsByStatus(): Promise<any[]> {
    const statusCounts = await prisma.appointment.groupBy({
      by: ['status'],
      _count: {
        id: true
      },
      orderBy: {
        _count: {
          id: 'desc'
        }
      }
    });

    return statusCounts.map(item => ({
      status: item.status,
      count: item._count.id
    }));
  }

  async getMonthlyRevenue(year: number): Promise<any[]> {
    const monthlyData = [];
    
    for (let month = 1; month <= 12; month++) {
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0, 23, 59, 59);

      const revenueResult = await prisma.payment.aggregate({
        where: {
          paidAt: {
            gte: startDate,
            lte: endDate
          }
        },
        _sum: {
          amount: true
        }
      });

      monthlyData.push({
        month: month,
        monthName: startDate.toLocaleString('pt-BR', { month: 'long' }),
        revenue: Number(revenueResult._sum.amount) || 0
      });
    }

    return monthlyData;
  }

  async getBarberPerformance(): Promise<any[]> {
    const barberStats = await prisma.appointment.groupBy({
      by: ['barberId'],
      where: {
        status: 'COMPLETED'
      },
      _count: {
        id: true
      },
      orderBy: {
        _count: {
          id: 'desc'
        }
      }
    });

    const barbersWithDetails = await Promise.all(
      barberStats.map(async (item) => {
        const barber = await prisma.barber.findUnique({
          where: { id: item.barberId }
        });

        // Calcular receita do barbeiro
        const revenueResult = await prisma.payment.aggregate({
          where: {
            appointment: {
              barberId: item.barberId,
              status: 'COMPLETED'
            }
          },
          _sum: {
            amount: true
          }
        });

        return {
          barberId: Number(item.barberId),
          barberName: barber?.fullName || 'Barbeiro não encontrado',
          completedAppointments: item._count.id,
          totalRevenue: Number(revenueResult._sum.amount) || 0,
          averageTicket: item._count.id > 0 ? 
            Number(revenueResult._sum.amount || 0) / item._count.id : 0
        };
      })
    );

    return barbersWithDetails;
  }

  async getTopClients(limit: number = 10): Promise<any[]> {
    const topClients = await prisma.appointment.groupBy({
      by: ['clientId'],
      where: {
        status: 'COMPLETED'
      },
      _count: {
        id: true
      },
      orderBy: {
        _count: {
          id: 'desc'
        }
      },
      take: limit
    });

    const clientsWithDetails = await Promise.all(
      topClients.map(async (item) => {
        const client = await prisma.client.findUnique({
          where: { id: item.clientId }
        });

        // Calcular valor gasto pelo cliente
        const spentResult = await prisma.payment.aggregate({
          where: {
            appointment: {
              clientId: item.clientId,
              status: 'COMPLETED'
            }
          },
          _sum: {
            amount: true
          }
        });

        return {
          clientId: Number(item.clientId),
          clientName: client?.fullName || 'Cliente não encontrado',
          visitCount: item._count.id,
          totalSpent: Number(spentResult._sum.amount) || 0,
          averageSpent: item._count.id > 0 ? 
            Number(spentResult._sum.amount || 0) / item._count.id : 0
        };
      })
    );

    return clientsWithDetails;
  }

  async getDashboardData(): Promise<any> {
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);

    // Receita do mês
    const monthRevenue = await prisma.payment.aggregate({
      where: {
        paidAt: {
          gte: startOfMonth,
          lte: endOfMonth
        }
      },
      _sum: {
        amount: true
      }
    });

    // Agendamentos do mês
    const monthAppointments = await prisma.appointment.count({
      where: {
        createdAt: {
          gte: startOfMonth,
          lte: endOfMonth
        }
      }
    });

    // Agendamentos de hoje
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const todayEnd = new Date(todayStart);
    todayEnd.setDate(todayEnd.getDate() + 1);

    const todayAppointments = await prisma.appointment.count({
      where: {
        appointmentTime: {
          gte: todayStart,
          lt: todayEnd
        }
      }
    });

    // Total de clientes
    const totalClients = await prisma.client.count();

    // Total de barbeiros ativos
    const activeBarbers = await prisma.barber.count({
      where: { active: true }
    });

    // Próximos agendamentos
    const upcomingAppointments = await prisma.appointment.count({
      where: {
        appointmentTime: { gte: new Date() },
        status: { in: ['SCHEDULED', 'CONFIRMED'] }
      }
    });

    return {
      monthRevenue: Number(monthRevenue._sum.amount) || 0,
      monthAppointments,
      todayAppointments,
      totalClients,
      activeBarbers,
      upcomingAppointments,
      period: {
        month: today.getMonth() + 1,
        year: today.getFullYear()
      }
    };
  }
}
