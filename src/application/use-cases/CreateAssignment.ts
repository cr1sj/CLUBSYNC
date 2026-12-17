import { Assignment, createAssignment } from '../../domain/assignment';
import { ConflictError, NotFoundError } from '../errors/errors';
import { CreateAssignmentCommand, CreateAssignmentUseCase } from '../ports/in/CreateAssignmentUseCase';
import { AssignmentRepository } from '../ports/out/AssignmentRepository';
import { ClubRepository } from '../ports/out/ClubRepository';
import { IdGenerator } from '../ports/out/IdGenerator';
import { RoomRepository } from '../ports/out/RoomRepository';

export class CreateAssignment implements CreateAssignmentUseCase {
  constructor(
    private readonly assignments: AssignmentRepository,
    private readonly clubs: ClubRepository,
    private readonly rooms: RoomRepository,
    private readonly ids: IdGenerator,
  ) {}

  async execute(command: CreateAssignmentCommand): Promise<Assignment> {
    const assignment = createAssignment({ id: this.ids.next(), ...command });

    const club = await this.clubs.findById(assignment.clubId);
    if (!club) throw new NotFoundError('El club no existe.');
    const room = await this.rooms.findById(assignment.roomId);
    if (!room) throw new NotFoundError('El aula no existe.');

    if (club.capacity > room.capacity) {
      throw new ConflictError('El aula no tiene capacidad suficiente para el club.');
    }
    if (await this.assignments.findByClubId(club.id)) {
      throw new ConflictError('El club ya tiene un horario asignado.');
    }
    if (await this.assignments.findBySlot(room.id, assignment.dayOfWeek, assignment.startHour)) {
      throw new ConflictError('El aula ya está ocupada en ese horario.');
    }
    return this.assignments.save(assignment);
  }
}