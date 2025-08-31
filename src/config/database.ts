import { PrismaClient } from '@prisma/client';

// Instância global do Prisma Client
let prisma: PrismaClient;

declare global {
  var __prisma: PrismaClient | undefined;
}

// Singleton pattern para evitar múltiplas instâncias
if (process.env.NODE_ENV === 'production') {
  prisma = new PrismaClient();
} else {
  if (!global.__prisma) {
    global.__prisma = new PrismaClient({
      log: ['query', 'info', 'warn', 'error'],
    });
  }
  prisma = global.__prisma;
}

// Conectar ao banco de dados
export async function connectDatabase() {
  try {
    // Comentado temporariamente até configurar Supabase
    // await prisma.$connect();
    console.log('⚠️  Conexão com banco desabilitada temporariamente');
    console.log('   Configure DATABASE_URL para conectar ao Supabase');
  } catch (error) {
    console.error('❌ Erro ao conectar ao banco de dados:', error);
    process.exit(1);
  }
}

// Desconectar do banco de dados
export async function disconnectDatabase() {
  try {
    await prisma.$disconnect();
    console.log('✅ Desconectado do banco de dados');
  } catch (error) {
    console.error('❌ Erro ao desconectar do banco:', error);
  }
}

export { prisma };
