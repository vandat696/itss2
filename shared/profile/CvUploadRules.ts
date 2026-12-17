export const maxCvSizeBytes = 5 * 1024 * 1024;
export const maxCvPages = 12;
export const acceptedCvExtensions = [".pdf", ".docx"] as const;
export const acceptedCvMimeTypes = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export type SupportedCvType = "pdf" | "docx";

export function detectCvFileType(fileName: string, mimeType: string, headerBytes: Uint8Array): SupportedCvType | null {
  const lower = fileName.toLowerCase();
  const isPdfSignature =
    headerBytes.length >= 5 &&
    headerBytes[0] === 0x25 && // %
    headerBytes[1] === 0x50 && // P
    headerBytes[2] === 0x44 && // D
    headerBytes[3] === 0x46 && // F
    headerBytes[4] === 0x2d; // -
  if (lower.endsWith(".pdf")) {
    if ((mimeType === "" || mimeType === "application/pdf") && isPdfSignature) return "pdf";
    return null;
  }

  const isZipSignature =
    headerBytes.length >= 4 &&
    headerBytes[0] === 0x50 && // P
    headerBytes[1] === 0x4b && // K
    headerBytes[2] === 0x03 &&
    headerBytes[3] === 0x04;
  if (lower.endsWith(".docx")) {
    if (
      (mimeType === "" ||
        mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
        mimeType === "application/octet-stream") &&
      isZipSignature
    ) {
      return "docx";
    }
    return null;
  }

  return null;
}
