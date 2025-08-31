import { FastifyInstance } from 'fastify';
import clientController from '../controllers/clientController.js';

export default async function clientRoutes(app: FastifyInstance) {
  await app.register(clientController);
}


