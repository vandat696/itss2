import { readFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { db } from "@/backend/database/PrismaClient";
import { profileId } from "./ProfileData";
import { cvDirectory } from "./CvStorage";

export async function downloadCv(id: string) {
  const snapshot = await db.cvSnapshot.findFirst({ where: { id, profileId } });
  const missing = () => new Response("Không tìm thấy tệp CV.", { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!snapshot) return missing();
  const directory = cvDirectory();
  const path = resolve(directory, snapshot.fileKey);
  if (!path.startsWith(directory + sep)) return missing();
  let file: Buffer;
  try { file = await readFile(path); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return missing();
    throw error;
  }
  const isDocx = snapshot.fileKey.toLowerCase().endsWith(".docx");
  return new Response(new Uint8Array(file), { headers: {
    "Content-Type": isDocx
      ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      : "application/pdf",
    "Content-Disposition": `attachment; filename="cv.${isDocx ? "docx" : "pdf"}"; filename*=UTF-8''${encodeURIComponent(snapshot.original).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16)}`)}`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  } });
}
