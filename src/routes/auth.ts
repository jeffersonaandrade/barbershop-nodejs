import { FastifyInstance } from 'fastify';
import authController from '../controllers/authController.js';

export default async function authRoutes(app: FastifyInstance) {
  await app.register(authController);
}


