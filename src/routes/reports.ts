import { FastifyInstance } from 'fastify';
import reportController from '../controllers/reportController.js';

export default async function reportRoutes(app: FastifyInstance) {
  await app.register(reportController);
}
