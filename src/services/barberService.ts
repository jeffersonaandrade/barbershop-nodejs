import { prisma } from '../config/database.js';
import { CreateBarberRequest, BarberResponse, PaginatedResponse } from '../types/index.js';

export class BarberService {
  
  async createBarber(data: CreateBarberRequest): Promise<BarberResponse> {
    const barber = await prisma.barber.create({
      data: {
        fullName: data.fullName,
        startTime: data.startTime,
        endTime: data.endTime,
        specialties: data.specialties
      }
    });

    return this.formatBarberResponse(barber);
  }

  async getAllBarbers(page: number = 1, pageSize: number = 10): Promise<PaginatedResponse<BarberResponse>> {
    const skip = (page - 1) * pageSize;
    
    const [barbers, total] = await Promise.all([
      prisma.barber.findMany({
        skip,
        take: pageSize,
        where: { active: true },
        orderBy: { fullName: 'asc' }
      }),
      prisma.barber.count({ where: { active: true } })
    ]);

    const totalPages = Math.ceil(total / pageSize);

    return {
      data: barbers.map(barber => this.formatBarberResponse(barber)),
      total,
      page,
      pageSize,
      totalPages
    };
  }

  async getBarberById(id: number): Promise<BarberResponse | null> {
    const barber = await prisma.barber.findUnique({
      where: { id: BigInt(id) },
      include: {
        appointments: {
          where: {
            appointmentTime: { gte: new Date() }
          },
          include: {
            client: true,
            service: true
          },
          orderBy: { appointmentTime: 'asc' }
        }
      }
    });

    if (!barber) {
      return null;
    }

    return this.formatBarberResponse(barber);
  }

  async updateBarber(id: number, data: Partial<CreateBarberRequest>): Promise<BarberResponse | null> {
    try {
      const barber = await prisma.barber.update({
        where: { id: BigInt(id) },
        data: {
          ...(data.fullName && { fullName: data.fullName }),
          ...(data.startTime && { startTime: data.startTime }),
          ...(data.endTime && { endTime: data.endTime }),
          ...(data.specialties && { specialties: data.specialties })
        }
      });

      return this.formatBarberResponse(barber);
    } catch (error) {
      return null;
    }
  }

  async deleteBarber(id: number): Promise<boolean> {
    try {
      // Verificar se o barbeiro tem agendamentos futuros
      const futureAppointments = await prisma.appointment.count({
        where: { 
          barberId: BigInt(id),
          appointmentTime: { gte: new Date() }
        }
      });

      if (futureAppointments > 0) {
        throw new Error('Não é possível excluir barbeiro com agendamentos futuros');
      }

      // Desativar ao invés de excluir (soft delete)
      await prisma.barber.update({
        where: { id: BigInt(id) },
        data: { active: false }
      });

      return true;
    } catch (error) {
      return false;
    }
  }

  async searchBarbers(query: string): Promise<BarberResponse[]> {
    const barbers = await prisma.barber.findMany({
      where: {
        AND: [
          { active: true },
          {
            OR: [
              { fullName: { contains: query, mode: 'insensitive' } },
              { specialties: { has: query } }
            ]
          }
        ]
      },
      orderBy: { fullName: 'asc' }
    });

    return barbers.map(barber => this.formatBarberResponse(barber));
  }

  async getBarbersBySpecialty(specialty: string): Promise<BarberResponse[]> {
    const barbers = await prisma.barber.findMany({
      where: {
        active: true,
        specialties: {
          has: specialty
        }
      },
      orderBy: { fullName: 'asc' }
    });

    return barbers.map(barber => this.formatBarberResponse(barber));
  }

  async getAvailableBarbers(date: Date, serviceId: number): Promise<BarberResponse[]> {
    // Buscar barbeiros que não tenham agendamentos no horário solicitado
    const barbers = await prisma.barber.findMany({
      where: {
        active: true,
        appointments: {
          none: {
            appointmentTime: {
              gte: new Date(date.getTime() - 60 * 60 * 1000), // 1 hora antes
              lte: new Date(date.getTime() + 60 * 60 * 1000)  // 1 hora depois
            }
          }
        }
      },
      orderBy: { fullName: 'asc' }
    });

    return barbers.map(barber => this.formatBarberResponse(barber));
  }

  async getBarberSchedule(id: number, date: string): Promise<any[]> {
    const startDate = new Date(date);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 1);

    const appointments = await prisma.appointment.findMany({
      where: {
        barberId: BigInt(id),
        appointmentTime: {
          gte: startDate,
          lt: endDate
        }
      },
      include: {
        client: true,
        service: true
      },
      orderBy: { appointmentTime: 'asc' }
    });

    return appointments.map(appointment => ({
      id: Number(appointment.id),
      appointmentTime: appointment.appointmentTime.toISOString(),
      status: appointment.status,
      client: appointment.client.fullName,
      service: appointment.service.name,
      duration: appointment.service.durationMinutes,
      notes: appointment.notes
    }));
  }

  private formatBarberResponse(barber: any): BarberResponse {
    return {
      id: Number(barber.id),
      fullName: barber.fullName,
      startTime: barber.startTime,
      endTime: barber.endTime,
      specialties: barber.specialties,
      active: barber.active,
      createdAt: barber.createdAt.toISOString(),
      updatedAt: barber.updatedAt.toISOString()
    };
  }
}


