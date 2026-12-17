import { Assignment } from '../../../domain/assignment';
export interface AssignmentRepository {
  findByClubId(clubId: number): Promise<Assignment | null>;
  findBySlot(roomId: number, dayOfWeek: number, startHour: number): Promise<Assignment | null>;
  save(assignment: Assignment): Promise<Assignment>;
}