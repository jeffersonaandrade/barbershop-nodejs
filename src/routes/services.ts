import { FastifyInstance } from 'fastify';
import serviceController from '../controllers/serviceController.js';

export default async function serviceRoutes(app: FastifyInstance) {
  await app.register(serviceController);
}


