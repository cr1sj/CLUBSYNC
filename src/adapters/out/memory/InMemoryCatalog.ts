import { Club, Room } from '../../../domain/catalog';
import { ClubRepository } from '../../../application/ports/out/ClubRepository';
import { RoomRepository } from '../../../application/ports/out/RoomRepository';

export class InMemoryClubRepository implements ClubRepository {
  constructor(private readonly clubs: Club[] = [
    { id: 1, name: 'Club de Robótica', capacity: 20 },
    { id: 2, name: 'Club de Ajedrez', capacity: 15 },
  ]) {}
  async findById(id: number) { return this.clubs.find((c) => c.id === id) ?? null; }
}

export class InMemoryRoomRepository implements RoomRepository {
  constructor(private readonly rooms: Room[] = [
    { id: 1, name: 'Aula 101', capacity: 30 },
    { id: 2, name: 'Aula 102', capacity: 25 },
    { id: 3, name: 'Laboratorio', capacity: 20 },
  ]) {}
  async findById(id: number) { return this.rooms.find((r) => r.id === id) ?? null; }
}