import bcrypt from 'bcrypt';
import { prisma } from '../config/database.js';
import { LoginRequest, JwtResponse } from '../types/index.js';
import { FastifyInstance } from 'fastify';

export class AuthService {
  private app: FastifyInstance;

  constructor(app: FastifyInstance) {
    this.app = app;
  }

  async authenticateUser(loginRequest: LoginRequest): Promise<JwtResponse> {
    const { username, password } = loginRequest;

    // Buscar usuário no banco de dados
    const user = await prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        password: true,
        email: true,
        role: true,
        active: true
      }
    });

    if (!user) {
      throw new Error('Credenciais inválidas');
    }

    if (!user.active) {
      throw new Error('Usuário inativo');
    }

    // Verificar senha
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new Error('Credenciais inválidas');
    }

    // Gerar token JWT
    const token = this.app.jwt.sign({
      id: Number(user.id),
      username: user.username,
      email: user.email,
      role: user.role
    });

    return {
      token,
      id: Number(user.id),
      username: user.username,
      email: user.email,
      roles: [`ROLE_${user.role}`] // Compatibilidade com formato Spring Security
    };
  }

  async hashPassword(password: string): Promise<string> {
    const saltRounds = 10;
    return bcrypt.hash(password, saltRounds);
  }

  async validateToken(token: string): Promise<any> {
    try {
      return this.app.jwt.verify(token);
    } catch (error) {
      throw new Error('Token inválido');
    }
  }
}


