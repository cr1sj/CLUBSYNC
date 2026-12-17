import { Room } from '../../../domain/catalog';
export interface RoomRepository { findById(id: number): Promise<Room | null> }
