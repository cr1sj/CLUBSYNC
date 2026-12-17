import { Router } from 'express';
import { AssignmentController } from './AssignmentController';

export function assignmentRoutes(controller: AssignmentController): Router {
  const router = Router();
  router.post('/assignments', controller.create);
  return router;
}