import { Assignment } from '../../../domain/assignment';

export interface CreateAssignmentCommand {
  clubId: number;
  roomId: number;
  dayOfWeek: number;
  startHour: number;
}

export interface CreateAssignmentUseCase {
  execute(command: CreateAssignmentCommand): Promise<Assignment>;
}