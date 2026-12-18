import { v2 as cloudinary } from "cloudinary";
import { ok, err, handle, requireRole } from "@/lib/api";
import { isDemo } from "@/lib/demo";

const MAX_BYTES = 5 * 1024 * 1024;

/** Checks the file's first bytes, not the name or the type the browser claims. */
function looksLikeImage(b: Buffer) {
  const jpeg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const png = b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const webp = b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP";
  return jpeg || png || webp;
}

export async function POST(req: Request) {
  return handle(async () => {
    const { response } = await requireRole(["ADMIN", "MODERATOR"]);
    if (response) return response;
    if (isDemo()) return err("demo_read_only", 403);
    if (!process.env.CLOUDINARY_CLOUD_NAME) return err("uploads_not_configured", 503);

    const file = (await req.formData()).get("file");
    if (!(file instanceof File)) return err("no_file");
    if (file.size > MAX_BYTES) return err("file_too_large", 413);
    const buffer = Buffer.from(await file.arrayBuffer());
    if (!looksLikeImage(buffer)) return err("not_an_image", 415);

    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    const result = await new Promise<{ secure_url: string }>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          { folder: "pawsible/pets", resource_type: "image", transformation: [{ width: 1600, crop: "limit", quality: "auto" }] },
          (error, res) => (error || !res ? reject(error) : resolve(res)),
        )
        .end(buffer);
    });
    return ok({ url: result.secure_url });
  });
}
