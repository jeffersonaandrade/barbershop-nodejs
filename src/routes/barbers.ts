import { FastifyInstance } from 'fastify';
import barberController from '../controllers/barberController.js';

export default async function barberRoutes(app: FastifyInstance) {
  await app.register(barberController);
}


