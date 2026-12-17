import { FormError } from "@/shared/FormValidation";
import { detectCvFileType, maxCvSizeBytes, type SupportedCvType } from "@/shared/profile/CvUploadRules";

export async function validatedCvFile(file: File): Promise<{ bytes: Buffer; fileType: SupportedCvType }> {
  if (!file.size) throw new FormError("Tệp CV đang trống.");
  if (file.size > maxCvSizeBytes) throw new FormError("Tệp CV tối đa 5 MB.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const fileType = detectCvFileType(file.name, file.type, bytes.subarray(0, 8));
  if (!fileType) throw new FormError("CV cần là tệp PDF hoặc DOCX hợp lệ (tối đa 5 MB).");
  return { bytes, fileType };
}

export async function validatedCvBytes(file: File) {
  const { bytes } = await validatedCvFile(file);
  return bytes;
}
