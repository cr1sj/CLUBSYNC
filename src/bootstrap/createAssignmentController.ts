import { AssignmentController } from '../adapters/in/http/AssignmentController';
import { InMemoryAssignmentRepository } from '../adapters/out/memory/InMemoryAssignmentRepository';
import { InMemoryClubRepository, InMemoryRoomRepository } from '../adapters/out/memory/InMemoryCatalog';
import { SystemIdGenerator } from '../adapters/out/system/SystemIdGenerator';
import { CreateAssignment } from '../application/use-cases/CreateAssignment';

export function createAssignmentController(): AssignmentController {
  const useCase = new CreateAssignment(
    new InMemoryAssignmentRepository(),
    new InMemoryClubRepository(),
    new InMemoryRoomRepository(),
    new SystemIdGenerator(),
  );
  return new AssignmentController(useCase);
}