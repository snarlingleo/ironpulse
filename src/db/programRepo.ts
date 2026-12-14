import { db } from './db';
import type { Program } from '../types';

/** Enregistre un programme et le rend actif (les précédents sont conservés, mais désactivés). */
export async function saveProgram(program: Omit<Program, 'id'>): Promise<number> {
  return db.transaction('rw', db.programs, async () => {
    await db.programs.toCollection().modify({ isActive: 0 });
    return db.programs.add({ ...program, isActive: 1 });
  });
}
