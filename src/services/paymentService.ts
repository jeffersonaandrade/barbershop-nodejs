import { prisma } from '../config/database';
import { CreatePaymentRequest, PaymentResponse, PaymentMethod } from '../types';

export class PaymentService {

  async createPayment(data: CreatePaymentRequest): Promise<PaymentResponse> {
    // Verificar se o agendamento existe
    const appointment = await prisma.appointment.findUnique({
      where: { id: BigInt(data.appointmentId) },
      include: { payment: true }
    });

    if (!appointment) {
      throw new Error('Agendamento não encontrado');
    }

    if (appointment.payment) {
      throw new Error('Agendamento já possui pagamento registrado');
    }

    // Criar o pagamento
    const payment = await prisma.payment.create({
      data: {
        appointmentId: BigInt(data.appointmentId),
        amount: data.amount,
        method: data.method,
        paidAt: new Date()
      }
    });

    return this.formatPaymentResponse(payment);
  }

  async getPaymentById(id: number): Promise<PaymentResponse | null> {
    const payment = await prisma.payment.findUnique({
      where: { id: BigInt(id) },
      include: {
        appointment: {
          include: {
            client: true,
            service: true
          }
        }
      }
    });

    if (!payment) {
      return null;
    }

    return this.formatPaymentResponse(payment);
  }

  async getPaymentsByDateRange(startDate: string, endDate: string): Promise<PaymentResponse[]> {
    const payments = await prisma.payment.findMany({
      where: {
        paidAt: {
          gte: new Date(startDate),
          lte: new Date(endDate)
        }
      },
      include: {
        appointment: {
          include: {
            client: true,
            service: true
          }
        }
      },
      orderBy: { paidAt: 'desc' }
    });

    return payments.map(payment => this.formatPaymentResponse(payment));
  }

  async getTotalRevenueByDateRange(startDate: string, endDate: string): Promise<number> {
    const result = await prisma.payment.aggregate({
      where: {
        paidAt: {
          gte: new Date(startDate),
          lte: new Date(endDate)
        }
      },
      _sum: {
        amount: true
      }
    });

    return Number(result._sum.amount) || 0;
  }

  async getPaymentsByMethod(method: PaymentMethod): Promise<PaymentResponse[]> {
    const payments = await prisma.payment.findMany({
      where: { method },
      include: {
        appointment: {
          include: {
            client: true,
            service: true
          }
        }
      },
      orderBy: { paidAt: 'desc' }
    });

    return payments.map(payment => this.formatPaymentResponse(payment));
  }

  async getPaymentsByAppointment(appointmentId: number): Promise<PaymentResponse | null> {
    const payment = await prisma.payment.findUnique({
      where: { appointmentId: BigInt(appointmentId) },
      include: {
        appointment: {
          include: {
            client: true,
            service: true
          }
        }
      }
    });

    if (!payment) {
      return null;
    }

    return this.formatPaymentResponse(payment);
  }

  async getRevenueByPaymentMethod(startDate: string, endDate: string): Promise<any[]> {
    const result = await prisma.payment.groupBy({
      by: ['method'],
      where: {
        paidAt: {
          gte: new Date(startDate),
          lte: new Date(endDate)
        }
      },
      _sum: {
        amount: true
      },
      _count: {
        id: true
      }
    });

    return result.map(item => ({
      method: item.method,
      totalRevenue: Number(item._sum.amount) || 0,
      transactionCount: item._count.id
    }));
  }

  async getDailyRevenue(date: string): Promise<number> {
    const startDate = new Date(date);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 1);

    const result = await prisma.payment.aggregate({
      where: {
        paidAt: {
          gte: startDate,
          lt: endDate
        }
      },
      _sum: {
        amount: true
      }
    });

    return Number(result._sum.amount) || 0;
  }

  private formatPaymentResponse(payment: any): PaymentResponse {
    return {
      id: Number(payment.id),
      appointmentId: Number(payment.appointmentId),
      amount: Number(payment.amount),
      method: payment.method,
      paidAt: payment.paidAt?.toISOString(),
      createdAt: payment.createdAt.toISOString(),
      updatedAt: payment.updatedAt.toISOString()
    };
  }
}
