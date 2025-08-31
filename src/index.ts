import { fastify } from 'fastify';
import { config } from './config/config.js';
import { setupPlugins } from './config/plugins.js';
import { setupRoutes } from './routes/index.js';

const app = fastify({
  logger: {
    level: config.NODE_ENV === 'development' ? 'info' : 'warn',
    transport: config.NODE_ENV === 'development' ? {
      target: 'pino-pretty',
      options: {
        colorize: true
      }
    } : undefined
  }
});

async function start() {
  try {
    // Registrar plugins
    await setupPlugins(app);
    
    // Registrar rotas
    await setupRoutes(app);

    // Iniciar servidor
    await app.listen({ 
      port: config.PORT, 
      host: '0.0.0.0' 
    });
    
    console.log(`🚀 Servidor rodando na porta ${config.PORT}`);
    console.log(`📚 Documentação disponível em http://localhost:${config.PORT}/docs`);
    
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Encerrando servidor...');
  await app.close();
  process.exit(0);
});

start();


