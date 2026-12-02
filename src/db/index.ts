import { drizzle } from 'drizzle-orm/postgres-js';
import * as schema from './schema';

// prepare: false is required by the Supabase transaction pooler.
export const db = drizzle({
  connection: { url: process.env.DATABASE_URL!, prepare: false },
  casing: 'snake_case',
  schema,
});
