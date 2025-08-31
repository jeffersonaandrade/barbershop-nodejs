import { Role, AppointmentStatus, PaymentMethod } from '@prisma/client';

// Re-export dos enums do Prisma
export { Role, AppointmentStatus, PaymentMethod };

// DTOs de Request (baseados nos DTOs Java)
export interface LoginRequest {
  username: string;
  password: string;
}

export interface CreateClientRequest {
  fullName: string;
  phone?: string;
  email?: string;
  birthDate?: string; // ISO date string
}

export interface CreateBarberRequest {
  fullName: string;
  startTime: string; // HH:mm format
  endTime: string;   // HH:mm format
  specialties: string[];
}

export interface CreateServiceRequest {
  name: string;
  description?: string;
  price: number;
  durationMinutes: number;
}

export interface CreateAppointmentRequest {
  clientId: number;
  barberId: number;
  serviceId: number;
  appointmentTime: string; // ISO datetime string
  notes?: string;
}

export interface CreatePaymentRequest {
  appointmentId: number;
  amount: number;
  method: PaymentMethod;
}

// DTOs de Response (baseados nos DTOs Java)
export interface JwtResponse {
  token: string;
  id: number;
  username: string;
  email: string;
  roles: string[];
}

export interface ClientResponse {
  id: number;
  fullName: string;
  phone?: string;
  email?: string;
  birthDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BarberResponse {
  id: number;
  fullName: string;
  startTime: string;
  endTime: string;
  specialties: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceResponse {
  id: number;
  name: string;
  description?: string;
  price: number;
  durationMinutes: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentResponse {
  id: number;
  appointmentId: number;
  amount: number;
  method: PaymentMethod;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
}

// Relatórios
export interface RevenueReportResponse {
  startDate: string;
  endDate: string;
  totalRevenue: number;
  totalAppointments: number;
  averageTicket: number;
}

export interface MostPopularServiceResponse {
  serviceId: number;
  serviceName: string;
  count: number;
  totalRevenue: number;
}

// Tipos utilitários
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T = any> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// Middleware types
export interface AuthenticatedUser {
  id: number;
  username: string;
  email: string;
  role: Role;
}

declare module 'fastify' {
  interface FastifyRequest {
    user?: AuthenticatedUser;
  }
}


