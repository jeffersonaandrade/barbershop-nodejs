import { FastifyInstance } from 'fastify';
import paymentController from '../controllers/paymentController.js';

export default async function paymentRoutes(app: FastifyInstance) {
  await app.register(paymentController);
}
