import { prisma } from '../config/database.js';
import { CreateAppointmentRequest, PaginatedResponse, AppointmentStatus } from '../types/index.js';

export class AppointmentService {
  
  async createAppointment(data: CreateAppointmentRequest): Promise<any> {
    // Validar se o horário não está no passado
    const appointmentTime = new Date(data.appointmentTime);
    if (appointmentTime <= new Date()) {
      throw new Error('Não é possível agendar para data/hora no passado');
    }

    // Verificar se o barbeiro existe e está ativo
    const barber = await prisma.barber.findUnique({
      where: { id: BigInt(data.barberId) }
    });
    
    if (!barber || !barber.active) {
      throw new Error('Barbeiro não encontrado ou inativo');
    }

    // Verificar se o serviço existe e está ativo
    const service = await prisma.service.findUnique({
      where: { id: BigInt(data.serviceId) }
    });
    
    if (!service || !service.active) {
      throw new Error('Serviço não encontrado ou inativo');
    }

    // Verificar se o cliente existe
    const client = await prisma.client.findUnique({
      where: { id: BigInt(data.clientId) }
    });
    
    if (!client) {
      throw new Error('Cliente não encontrado');
    }

    // Verificar conflitos de horário
    const startTime = appointmentTime;
    const endTime = new Date(startTime.getTime() + service.durationMinutes * 60000);
    
    const conflictingAppointment = await prisma.appointment.findFirst({
      where: {
        barberId: BigInt(data.barberId),
        status: { notIn: ['CANCELLED', 'NO_SHOW'] },
        appointmentTime: {
          lt: endTime,
          gte: new Date(startTime.getTime() - service.durationMinutes * 60000)
        }
      }
    });

    if (conflictingAppointment) {
      throw new Error('Barbeiro já possui agendamento neste horário');
    }

    // Verificar horário de funcionamento do barbeiro
    const appointmentHour = appointmentTime.getHours();
    const appointmentMinute = appointmentTime.getMinutes();
    const appointmentTimeString = `${appointmentHour.toString().padStart(2, '0')}:${appointmentMinute.toString().padStart(2, '0')}`;
    
    if (appointmentTimeString < barber.startTime || appointmentTimeString >= barber.endTime) {
      throw new Error(`Horário fora do funcionamento do barbeiro (${barber.startTime} - ${barber.endTime})`);
    }

    // Criar o agendamento
    const appointment = await prisma.appointment.create({
      data: {
        clientId: BigInt(data.clientId),
        barberId: BigInt(data.barberId),
        serviceId: BigInt(data.serviceId),
        appointmentTime: appointmentTime,
        notes: data.notes || null,
        status: 'SCHEDULED'
      },
      include: {
        client: true,
        barber: true,
        service: true
      }
    });

    return this.formatAppointmentResponse(appointment);
  }

  async getAllAppointments(
    page: number = 1, 
    pageSize: number = 10,
    status?: AppointmentStatus,
    barberId?: number,
    clientId?: number,
    date?: string
  ): Promise<PaginatedResponse<any>> {
    const skip = (page - 1) * pageSize;
    
    const whereClause: any = {};
    
    if (status) whereClause.status = status;
    if (barberId) whereClause.barberId = BigInt(barberId);
    if (clientId) whereClause.clientId = BigInt(clientId);
    
    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + 1);
      
      whereClause.appointmentTime = {
        gte: startDate,
        lt: endDate
      };
    }
    
    const [appointments, total] = await Promise.all([
      prisma.appointment.findMany({
        skip,
        take: pageSize,
        where: whereClause,
        include: {
          client: true,
          barber: true,
          service: true,
          payment: true
        },
        orderBy: { appointmentTime: 'asc' }
      }),
      prisma.appointment.count({ where: whereClause })
    ]);

    const totalPages = Math.ceil(total / pageSize);

    return {
      data: appointments.map(appointment => this.formatAppointmentResponse(appointment)),
      total,
      page,
      pageSize,
      totalPages
    };
  }

  async getAppointmentById(id: number): Promise<any | null> {
    const appointment = await prisma.appointment.findUnique({
      where: { id: BigInt(id) },
      include: {
        client: true,
        barber: true,
        service: true,
        payment: true
      }
    });

    if (!appointment) {
      return null;
    }

    return this.formatAppointmentResponse(appointment);
  }

  async updateAppointmentStatus(id: number, status: AppointmentStatus): Promise<any | null> {
    try {
      const appointment = await prisma.appointment.update({
        where: { id: BigInt(id) },
        data: { status },
        include: {
          client: true,
          barber: true,
          service: true,
          payment: true
        }
      });

      return this.formatAppointmentResponse(appointment);
    } catch (error) {
      return null;
    }
  }

  async updateAppointment(id: number, data: Partial<CreateAppointmentRequest>): Promise<any | null> {
    try {
      // Se está alterando horário, verificar conflitos
      if (data.appointmentTime) {
        const appointmentTime = new Date(data.appointmentTime);
        if (appointmentTime <= new Date()) {
          throw new Error('Não é possível reagendar para data/hora no passado');
        }

        // Buscar o agendamento atual para verificar conflitos
        const currentAppointment = await prisma.appointment.findUnique({
          where: { id: BigInt(id) },
          include: { service: true }
        });

        if (!currentAppointment) {
          throw new Error('Agendamento não encontrado');
        }

        const barberId = data.barberId ? BigInt(data.barberId) : currentAppointment.barberId;
        const serviceId = data.serviceId ? BigInt(data.serviceId) : currentAppointment.serviceId;

        // Buscar dados do serviço para calcular duração
        const service = await prisma.service.findUnique({
          where: { id: serviceId }
        });

        if (service) {
          const endTime = new Date(appointmentTime.getTime() + service.durationMinutes * 60000);
          
          const conflictingAppointment = await prisma.appointment.findFirst({
            where: {
              id: { not: BigInt(id) }, // Excluir o próprio agendamento
              barberId: barberId,
              status: { notIn: ['CANCELLED', 'NO_SHOW'] },
              appointmentTime: {
                lt: endTime,
                gte: new Date(appointmentTime.getTime() - service.durationMinutes * 60000)
              }
            }
          });

          if (conflictingAppointment) {
            throw new Error('Barbeiro já possui agendamento neste horário');
          }
        }
      }

      const updateData: any = {};
      if (data.clientId) updateData.clientId = BigInt(data.clientId);
      if (data.barberId) updateData.barberId = BigInt(data.barberId);
      if (data.serviceId) updateData.serviceId = BigInt(data.serviceId);
      if (data.appointmentTime) updateData.appointmentTime = new Date(data.appointmentTime);
      if (data.notes !== undefined) updateData.notes = data.notes || null;

      const appointment = await prisma.appointment.update({
        where: { id: BigInt(id) },
        data: updateData,
        include: {
          client: true,
          barber: true,
          service: true,
          payment: true
        }
      });

      return this.formatAppointmentResponse(appointment);
    } catch (error) {
      throw error;
    }
  }

  async deleteAppointment(id: number): Promise<boolean> {
    try {
      const appointment = await prisma.appointment.findUnique({
        where: { id: BigInt(id) },
        include: { payment: true }
      });

      if (!appointment) {
        return false;
      }

      // Se tem pagamento, não pode excluir - apenas cancelar
      if (appointment.payment) {
        await prisma.appointment.update({
          where: { id: BigInt(id) },
          data: { status: 'CANCELLED' }
        });
      } else {
        // Se não tem pagamento, pode excluir
        await prisma.appointment.delete({
          where: { id: BigInt(id) }
        });
      }

      return true;
    } catch (error) {
      return false;
    }
  }

  async getAppointmentsByDateRange(startDate: string, endDate: string): Promise<any[]> {
    const appointments = await prisma.appointment.findMany({
      where: {
        appointmentTime: {
          gte: new Date(startDate),
          lte: new Date(endDate)
        }
      },
      include: {
        client: true,
        barber: true,
        service: true,
        payment: true
      },
      orderBy: { appointmentTime: 'asc' }
    });

    return appointments.map(appointment => this.formatAppointmentResponse(appointment));
  }

  async getUpcomingAppointments(limit: number = 10): Promise<any[]> {
    const appointments = await prisma.appointment.findMany({
      where: {
        appointmentTime: { gte: new Date() },
        status: { in: ['SCHEDULED', 'CONFIRMED'] }
      },
      include: {
        client: true,
        barber: true,
        service: true
      },
      orderBy: { appointmentTime: 'asc' },
      take: limit
    });

    return appointments.map(appointment => this.formatAppointmentResponse(appointment));
  }

  async getTodayAppointments(): Promise<any[]> {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const appointments = await prisma.appointment.findMany({
      where: {
        appointmentTime: {
          gte: today,
          lt: tomorrow
        }
      },
      include: {
        client: true,
        barber: true,
        service: true,
        payment: true
      },
      orderBy: { appointmentTime: 'asc' }
    });

    return appointments.map(appointment => this.formatAppointmentResponse(appointment));
  }

  private formatAppointmentResponse(appointment: any): any {
    return {
      id: Number(appointment.id),
      appointmentTime: appointment.appointmentTime.toISOString(),
      status: appointment.status,
      notes: appointment.notes,
      createdAt: appointment.createdAt.toISOString(),
      updatedAt: appointment.updatedAt.toISOString(),
      client: {
        id: Number(appointment.client.id),
        fullName: appointment.client.fullName,
        phone: appointment.client.phone,
        email: appointment.client.email
      },
      barber: {
        id: Number(appointment.barber.id),
        fullName: appointment.barber.fullName,
        specialties: appointment.barber.specialties
      },
      service: {
        id: Number(appointment.service.id),
        name: appointment.service.name,
        price: Number(appointment.service.price),
        durationMinutes: appointment.service.durationMinutes
      },
      payment: appointment.payment ? {
        id: Number(appointment.payment.id),
        amount: Number(appointment.payment.amount),
        method: appointment.payment.method,
        paidAt: appointment.payment.paidAt?.toISOString()
      } : null
    };
  }
}


