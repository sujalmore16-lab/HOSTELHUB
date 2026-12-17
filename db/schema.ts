import { pgTable, serial, text, integer, doublePrecision, jsonb, timestamp, index } from "drizzle-orm/pg-core";

export const pgListings = pgTable(
  "pg_listings",
  {
    id: serial().primaryKey(),
    ownerId: text("owner_id").notNull(),
    name: text().notNull(),
    area: text().notNull(),
    price: integer().notNull(),
    distanceKm: doublePrecision("distance_km").notNull(),
    phone: text().notNull(),
    pgType: text("pg_type").notNull(),
    facilities: jsonb().$type<string[]>().notNull().default([]),
    photoKey: text("photo_key"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("pg_listings_owner_idx").on(t.ownerId)],
);
