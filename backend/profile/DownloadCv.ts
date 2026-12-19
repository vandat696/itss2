import { readFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { getCurrentUser } from "@/backend/auth/Session";
import { db } from "@/backend/database/PrismaClient";
import { cvDirectory } from "./CvStorage";

export async function downloadCv(id: string) {
  const user = await getCurrentUser();
  if (!user) {
    return new Response("Vui lòng đăng nhập để tải CV.", {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    });
  }
  const snapshot = await db.cvSnapshot.findFirst({
    where: { id, profile: { userId: user.id } },
    select: { fileKey: true, fileData: true, original: true },
  });
  const missing = () =>
    new Response("Không tìm thấy tệp CV.", { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!snapshot) return missing();
  let file = snapshot.fileData;
  if (!file) {
    const directory = cvDirectory();
    const path = resolve(directory, snapshot.fileKey);
    if (!path.startsWith(directory + sep)) return missing();
    try {
      file = await readFile(path);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return missing();
      throw error;
    }
  }
  const isDocx = snapshot.fileKey.toLowerCase().endsWith(".docx");
  const contentType = isDocx
    ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    : "application/pdf";
  const fallbackName = isDocx ? "cv.docx" : "cv.pdf";
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${fallbackName}"; filename*=UTF-8''${encodeURIComponent(snapshot.original).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16)}`)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
