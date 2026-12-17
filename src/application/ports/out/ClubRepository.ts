import { Club } from '../../../domain/catalog';
export interface ClubRepository { findById(id: number): Promise<Club | null> }
