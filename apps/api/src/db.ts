import { drizzle } from "drizzle-orm/d1";

export const db = (d1: D1Database) => drizzle(d1);

export type DB = ReturnType<typeof db>;
