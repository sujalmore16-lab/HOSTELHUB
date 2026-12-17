import type { Config, Context } from "@netlify/functions";
import { getStore } from "@netlify/blobs";

export default async (req: Request, context: Context) => {
  const photo = await getStore("pg-photos").getWithMetadata(context.params.key, { type: "arrayBuffer" });
  if (!photo) return new Response("Not found", { status: 404 });
  return new Response(photo.data, {
    headers: {
      "Content-Type": String(photo.metadata.contentType || "image/jpeg"),
      // Keys are random and never reused, so photos can be cached forever
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
};

export const config: Config = {
  path: "/api/photos/:key",
  method: "GET",
};
