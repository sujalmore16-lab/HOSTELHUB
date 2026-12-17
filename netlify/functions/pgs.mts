import type { Config, Context } from "@netlify/functions";
import { getUser, verifyRequestOrigin, AuthError } from "@netlify/identity";
import { getStore } from "@netlify/blobs";
import { and, desc, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { pgListings } from "../../db/schema.js";

const FACILITIES = ["Wi-Fi", "Food Available", "Laundry", "Security", "Parking", "AC Available", "Furnished", "Kitchen", "Shared Room", "Single Room", "Bed"];
const PG_TYPES = ["Boys", "Girls", "Co-ed"];
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

type Listing = typeof pgListings.$inferSelect;

// Public shape of a listing: never exposes the owner's account id
const toPublic = (p: Listing) => ({
  id: p.id,
  name: p.name,
  area: p.area,
  price: p.price,
  dist: p.distanceKm,
  phone: p.phone,
  badge: p.pgType + " PG",
  fac: p.facilities,
  img: p.photoKey ? "/api/photos/" + p.photoKey : null,
});

const error = (message: string, status: number) => Response.json({ error: message }, { status });

function parseListing(body: any) {
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const name = str(body?.name, 50);
  const area = str(body?.area, 50);
  const phone = str(body?.phone, 10);
  const pgType = str(body?.pgType, 10);
  const price = Number(body?.price);
  const distanceKm = Number(body?.dist);
  const facilities = Array.isArray(body?.fac) ? [...new Set(body.fac.filter((f: unknown) => FACILITIES.includes(f as string)))] as string[] : [];

  if (!name || !area) return { error: "PG name and area are required." };
  if (!Number.isInteger(price) || price < 500 || price > 100000) return { error: "Rent must be between ₹500 and ₹1,00,000." };
  if (!Number.isFinite(distanceKm) || distanceKm < 0 || distanceKm > 50) return { error: "Distance must be between 0 and 50 km." };
  if (!/^[0-9]{10}$/.test(phone)) return { error: "Phone must be 10 digits." };
  if (!PG_TYPES.includes(pgType)) return { error: "Invalid PG type." };
  if (!facilities.length) return { error: "Select at least one facility." };
  return { value: { name, area, price, distanceKm: Math.round(distanceKm * 10) / 10, phone, pgType, facilities } };
}

async function savePhoto(dataUrl: unknown): Promise<string | null> {
  if (typeof dataUrl !== "string" || !dataUrl) return null;
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m) throw new Error("Unsupported photo format.");
  const bytes = Buffer.from(m[2], "base64");
  if (bytes.byteLength > MAX_PHOTO_BYTES) throw new Error("Photo is too large.");
  const key = crypto.randomUUID();
  await getStore("pg-photos").set(key, new Blob([bytes]), { metadata: { contentType: m[1] } });
  return key;
}

export default async (req: Request, context: Context) => {
  const { id } = context.params;
  const mine = new URL(req.url).pathname === "/api/pgs/mine";

  // Public listing feed
  if (req.method === "GET" && !mine && !id) {
    const rows = await db.select().from(pgListings).orderBy(desc(pgListings.createdAt));
    return Response.json(rows.map(toPublic));
  }

  // Everything else requires a logged-in owner
  const user = await getUser();
  if (!user) return error("Please log in again.", 401);

  if (req.method === "GET" && mine) {
    const rows = await db.select().from(pgListings).where(eq(pgListings.ownerId, user.id)).orderBy(desc(pgListings.createdAt));
    return Response.json(rows.map(toPublic));
  }

  // Auth is cookie-based, so reject cross-site writes
  try {
    verifyRequestOrigin(req);
  } catch (e) {
    if (e instanceof AuthError) return error("Forbidden", 403);
    throw e;
  }

  if (req.method === "POST" && !id && !mine) {
    let body: any;
    try { body = await req.json(); } catch { return error("Invalid request body.", 400); }
    const parsed = parseListing(body);
    if (parsed.error) return error(parsed.error, 400);
    let photoKey: string | null;
    try { photoKey = await savePhoto(body.img); } catch (e) { return error((e as Error).message, 400); }
    const [row] = await db.insert(pgListings).values({ ...parsed.value!, ownerId: user.id, photoKey }).returning();
    return Response.json(toPublic(row), { status: 201 });
  }

  if (req.method === "DELETE" && id) {
    const listingId = Number(id);
    if (!Number.isInteger(listingId)) return error("Not found", 404);
    const [row] = await db.delete(pgListings).where(and(eq(pgListings.id, listingId), eq(pgListings.ownerId, user.id))).returning();
    if (!row) return error("Not found", 404);
    if (row.photoKey) await getStore("pg-photos").delete(row.photoKey);
    return new Response(null, { status: 204 });
  }

  return error("Method not allowed", 405);
};

export const config: Config = {
  path: ["/api/pgs", "/api/pgs/mine", "/api/pgs/:id"],
};
