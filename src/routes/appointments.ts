import { FastifyInstance } from 'fastify';
import appointmentController from '../controllers/appointmentController.js';

export default async function appointmentRoutes(app: FastifyInstance) {
  await app.register(appointmentController);
}


