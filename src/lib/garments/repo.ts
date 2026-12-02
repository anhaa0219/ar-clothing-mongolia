import { desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { garments } from '@/db/schema';
import type { Garment, GarmentCategory, GarmentPoints } from '@/types/garment';

export type ReadyData = {
  originalUrl: string;
  imageUrl: string;
  partsUrl: string;
  width: number;
  height: number;
  points: GarmentPoints;
};

type GarmentRow = typeof garments.$inferSelect;

function toGarment(row: GarmentRow): Garment | null {
  const { imageUrl, partsUrl, width, height, points } = row;
  if (!imageUrl || !partsUrl || !width || !height || !points) return null;
  return { id: row.id, name: row.name, category: row.category, layer: row.layer, imageUrl, partsUrl, width, height, points };
}

export async function insertProcessingGarment(row: { name: string; category: GarmentCategory; layer: number }): Promise<string> {
  const [inserted] = await db.insert(garments).values(row).returning({ id: garments.id });
  return inserted.id;
}

export async function markGarmentReady(id: string, data: ReadyData): Promise<Garment> {
  const [row] = await db.update(garments).set({ ...data, status: 'ready' }).where(eq(garments.id, id)).returning();
  const garment = row ? toGarment(row) : null;
  if (!garment) throw new Error(`Garment ${id} could not be marked ready`);
  return garment;
}

export async function markGarmentFailed(id: string): Promise<void> {
  await db.update(garments).set({ status: 'failed' }).where(eq(garments.id, id));
}

/** Ready garments, newest first. */
export async function listReadyGarments(): Promise<Garment[]> {
  const rows = await db.select().from(garments).where(eq(garments.status, 'ready')).orderBy(desc(garments.createdAt));
  return rows.map(toGarment).filter((garment): garment is Garment => garment !== null);
}
