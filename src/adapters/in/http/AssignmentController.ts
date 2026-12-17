import { Request, Response } from 'express';
import { InvalidAssignmentError } from '../../../domain/assignment';
import { ConflictError, NotFoundError } from '../../../application/errors/errors';
import { CreateAssignmentUseCase } from '../../../application/ports/in/CreateAssignmentUseCase';

export class AssignmentController {
  constructor(private readonly createAssignment: CreateAssignmentUseCase) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    try {
      const assignment = await this.createAssignment.execute({
        clubId: Number(body.clubId),
        roomId: Number(body.roomId),
        dayOfWeek: Number(body.dayOfWeek),
        startHour: Number(body.startHour),
      });
      res.status(201).json({ data: assignment });
    } catch (error) {
      if (error instanceof InvalidAssignmentError) res.status(400).json({ error: error.message });
      else if (error instanceof NotFoundError) res.status(404).json({ error: error.message });
      else if (error instanceof ConflictError) res.status(409).json({ error: error.message });
      else {
        console.error(error);
        res.status(500).json({ error: 'Error interno del servidor.' });
      }
    }
  };
}