import { Assignment } from '../../../domain/assignment';
import { ConflictError } from '../../../application/errors/errors';
import { AssignmentRepository } from '../../../application/ports/out/AssignmentRepository';

export class InMemoryAssignmentRepository implements AssignmentRepository {
  private readonly items: Assignment[] = [];

  async findByClubId(clubId: number) {
    return this.items.find((a) => a.clubId === clubId) ?? null;
  }
  async findBySlot(roomId: number, dayOfWeek: number, startHour: number) {
    return this.items.find((a) => a.roomId === roomId && a.dayOfWeek === dayOfWeek && a.startHour === startHour) ?? null;
  }
  async save(assignment: Assignment) {
    const taken = this.items.some((a) =>
      a.clubId === assignment.clubId ||
      (a.roomId === assignment.roomId && a.dayOfWeek === assignment.dayOfWeek && a.startHour === assignment.startHour));
    if (taken) throw new ConflictError('El aula o el club ya están asignados.');
    this.items.push(assignment);
    return assignment;
  }
}