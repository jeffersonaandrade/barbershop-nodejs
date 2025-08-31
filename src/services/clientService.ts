import { prisma } from '../config/database.js';
import { CreateClientRequest, ClientResponse, PaginatedResponse } from '../types/index.js';

export class ClientService {
  
  async createClient(data: CreateClientRequest): Promise<ClientResponse> {
    const client = await prisma.client.create({
      data: {
        fullName: data.fullName,
        phone: data.phone || null,
        email: data.email || null,
        birthDate: data.birthDate ? new Date(data.birthDate) : null
      }
    });

    return this.formatClientResponse(client);
  }

  async getAllClients(page: number = 1, pageSize: number = 10): Promise<PaginatedResponse<ClientResponse>> {
    const skip = (page - 1) * pageSize;
    
    const [clients, total] = await Promise.all([
      prisma.client.findMany({
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' }
      }),
      prisma.client.count()
    ]);

    const totalPages = Math.ceil(total / pageSize);

    return {
      data: clients.map(client => this.formatClientResponse(client)),
      total,
      page,
      pageSize,
      totalPages
    };
  }

  async getClientById(id: number): Promise<ClientResponse | null> {
    const client = await prisma.client.findUnique({
      where: { id: BigInt(id) },
      include: {
        appointments: {
          include: {
            service: true,
            barber: true,
            payment: true
          },
          orderBy: { appointmentTime: 'desc' }
        }
      }
    });

    if (!client) {
      return null;
    }

    return this.formatClientResponse(client);
  }

  async updateClient(id: number, data: Partial<CreateClientRequest>): Promise<ClientResponse | null> {
    try {
      const client = await prisma.client.update({
        where: { id: BigInt(id) },
        data: {
          ...(data.fullName && { fullName: data.fullName }),
          ...(data.phone !== undefined && { phone: data.phone || null }),
          ...(data.email !== undefined && { email: data.email || null }),
          ...(data.birthDate !== undefined && { birthDate: data.birthDate ? new Date(data.birthDate) : null })
        }
      });

      return this.formatClientResponse(client);
    } catch (error) {
      return null;
    }
  }

  async deleteClient(id: number): Promise<boolean> {
    try {
      // Verificar se o cliente tem agendamentos
      const appointmentsCount = await prisma.appointment.count({
        where: { clientId: BigInt(id) }
      });

      if (appointmentsCount > 0) {
        throw new Error('Não é possível excluir cliente com agendamentos');
      }

      await prisma.client.delete({
        where: { id: BigInt(id) }
      });

      return true;
    } catch (error) {
      return false;
    }
  }

  async searchClients(query: string): Promise<ClientResponse[]> {
    const clients = await prisma.client.findMany({
      where: {
        OR: [
          { fullName: { contains: query, mode: 'insensitive' } },
          { email: { contains: query, mode: 'insensitive' } },
          { phone: { contains: query, mode: 'insensitive' } }
        ]
      },
      orderBy: { fullName: 'asc' }
    });

    return clients.map(client => this.formatClientResponse(client));
  }

  private formatClientResponse(client: any): ClientResponse {
    return {
      id: Number(client.id),
      fullName: client.fullName,
      phone: client.phone,
      email: client.email,
      birthDate: client.birthDate ? client.birthDate.toISOString().split('T')[0] : undefined,
      createdAt: client.createdAt.toISOString(),
      updatedAt: client.updatedAt.toISOString()
    };
  }
}


