import { randomUUID } from 'node:crypto';
import { IdGenerator } from '../../../application/ports/out/IdGenerator';

export class SystemIdGenerator implements IdGenerator {
  next(): string { return randomUUID(); }
}