export interface Assignment {
  id: string;
  clubId: number;
  roomId: number;
  dayOfWeek: number;
  startHour: number;
}

export class InvalidAssignmentError extends Error {}

function requireInt(name: string, value: number, min: number, max = Number.MAX_SAFE_INTEGER) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new InvalidAssignmentError(`${name} debe ser un entero entre ${min} y ${max === Number.MAX_SAFE_INTEGER ? 'infinito' : max}.`);
  }
}

export function createAssignment(input: Assignment): Assignment {
  requireInt('clubId', input.clubId, 1);
  requireInt('roomId', input.roomId, 1);
  requireInt('dayOfWeek', input.dayOfWeek, 1, 7);
  requireInt('startHour', input.startHour, 7, 21);
  return { ...input };
}