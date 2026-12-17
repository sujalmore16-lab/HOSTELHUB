CREATE TABLE "pg_listings" (
	"id" serial PRIMARY KEY,
	"owner_id" text NOT NULL,
	"name" text NOT NULL,
	"area" text NOT NULL,
	"price" integer NOT NULL,
	"distance_km" double precision NOT NULL,
	"phone" text NOT NULL,
	"pg_type" text NOT NULL,
	"facilities" jsonb DEFAULT '[]' NOT NULL,
	"photo_key" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "pg_listings_owner_idx" ON "pg_listings" ("owner_id");