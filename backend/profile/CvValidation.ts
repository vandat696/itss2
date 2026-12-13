import { FormError } from "@/shared/FormValidation";
import { maxCvSizeBytes } from "@/shared/profile/CvUploadRules";

export async function validatedCvBytes(file: File) {
  if (!file.size || file.size > maxCvSizeBytes || !file.name.toLowerCase().endsWith(".pdf")
    || (file.type && file.type !== "application/pdf")
    || Buffer.from(await file.slice(0, 5).arrayBuffer()).toString() !== "%PDF-") {
    throw new FormError("CV cần là tệp PDF hợp lệ, tối đa 5 MB. Bạn có thể bỏ tệp và lưu hồ sơ thủ công.");
  }
  return Buffer.from(await file.arrayBuffer());
}
