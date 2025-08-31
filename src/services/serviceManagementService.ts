import { prisma } from '../config/database.js';
import { CreateServiceRequest, ServiceResponse, PaginatedResponse } from '../types/index.js';

export class ServiceManagementService {
  
  async createService(data: CreateServiceRequest): Promise<ServiceResponse> {
    const service = await prisma.service.create({
      data: {
        name: data.name,
        description: data.description || null,
        price: data.price,
        durationMinutes: data.durationMinutes
      }
    });

    return this.formatServiceResponse(service);
  }

  async getAllServices(page: number = 1, pageSize: number = 10, includeInactive: boolean = false): Promise<PaginatedResponse<ServiceResponse>> {
    const skip = (page - 1) * pageSize;
    const whereClause = includeInactive ? {} : { active: true };
    
    const [services, total] = await Promise.all([
      prisma.service.findMany({
        skip,
        take: pageSize,
        where: whereClause,
        orderBy: { name: 'asc' }
      }),
      prisma.service.count({ where: whereClause })
    ]);

    const totalPages = Math.ceil(total / pageSize);

    return {
      data: services.map(service => this.formatServiceResponse(service)),
      total,
      page,
      pageSize,
      totalPages
    };
  }

  async getServiceById(id: number): Promise<ServiceResponse | null> {
    const service = await prisma.service.findUnique({
      where: { id: BigInt(id) }
    });

    if (!service) {
      return null;
    }

    return this.formatServiceResponse(service);
  }

  async updateService(id: number, data: Partial<CreateServiceRequest>): Promise<ServiceResponse | null> {
    try {
      const service = await prisma.service.update({
        where: { id: BigInt(id) },
        data: {
          ...(data.name && { name: data.name }),
          ...(data.description !== undefined && { description: data.description || null }),
          ...(data.price !== undefined && { price: data.price }),
          ...(data.durationMinutes !== undefined && { durationMinutes: data.durationMinutes })
        }
      });

      return this.formatServiceResponse(service);
    } catch (error) {
      return null;
    }
  }

  async deleteService(id: number): Promise<boolean> {
    try {
      // Verificar se o serviço tem agendamentos
      const appointmentsCount = await prisma.appointment.count({
        where: { serviceId: BigInt(id) }
      });

      if (appointmentsCount > 0) {
        // Desativar ao invés de excluir (soft delete)
        await prisma.service.update({
          where: { id: BigInt(id) },
          data: { active: false }
        });
      } else {
        // Excluir se não houver agendamentos
        await prisma.service.delete({
          where: { id: BigInt(id) }
        });
      }

      return true;
    } catch (error) {
      return false;
    }
  }

  async toggleServiceStatus(id: number): Promise<ServiceResponse | null> {
    try {
      const service = await prisma.service.findUnique({
        where: { id: BigInt(id) }
      });

      if (!service) {
        return null;
      }

      const updatedService = await prisma.service.update({
        where: { id: BigInt(id) },
        data: { active: !service.active }
      });

      return this.formatServiceResponse(updatedService);
    } catch (error) {
      return null;
    }
  }

  async searchServices(query: string): Promise<ServiceResponse[]> {
    const services = await prisma.service.findMany({
      where: {
        AND: [
          { active: true },
          {
            OR: [
              { name: { contains: query, mode: 'insensitive' } },
              { description: { contains: query, mode: 'insensitive' } }
            ]
          }
        ]
      },
      orderBy: { name: 'asc' }
    });

    return services.map(service => this.formatServiceResponse(service));
  }

  async getServicesByPriceRange(minPrice: number, maxPrice: number): Promise<ServiceResponse[]> {
    const services = await prisma.service.findMany({
      where: {
        active: true,
        price: {
          gte: minPrice,
          lte: maxPrice
        }
      },
      orderBy: { price: 'asc' }
    });

    return services.map(service => this.formatServiceResponse(service));
  }

  async getServicesByDuration(maxDuration: number): Promise<ServiceResponse[]> {
    const services = await prisma.service.findMany({
      where: {
        active: true,
        durationMinutes: { lte: maxDuration }
      },
      orderBy: { durationMinutes: 'asc' }
    });

    return services.map(service => this.formatServiceResponse(service));
  }

  async getMostPopularServices(limit: number = 10): Promise<any[]> {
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
        return {
          serviceId: Number(item.serviceId),
          serviceName: service?.name || 'Serviço não encontrado',
          count: item._count.serviceId,
          price: service?.price || 0
        };
      })
    );

    return servicesWithDetails;
  }

  private formatServiceResponse(service: any): ServiceResponse {
    return {
      id: Number(service.id),
      name: service.name,
      description: service.description,
      price: Number(service.price),
      durationMinutes: service.durationMinutes,
      active: service.active,
      createdAt: service.createdAt.toISOString(),
      updatedAt: service.updatedAt.toISOString()
    };
  }
}


