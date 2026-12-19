import { z } from "zod";
import { long, short } from "@/shared/FormValidation";

export const experienceTypes = ["Thực tập", "Bán thời gian", "Toàn thời gian", "Freelance", "Tình nguyện", "Khác"] as const;

const entrySchema = z.object({
  title: short,
  description: long,
  category: z.enum(["", ...experienceTypes]),
  git: z.string().trim().refine(value => {
    if (!value) return true;
    return /^https?:\/\//i.test(value) && URL.canParse(value);
  }, "Link Git cần bắt đầu bằng https:// hoặc http:// và có địa chỉ hợp lệ."),
});

export type ProfileEntry = z.infer<typeof entrySchema>;
export const blankEntry: ProfileEntry = { title: "", description: "", category: "", git: "" };

// Existing profiles, API clients and CV imports can still supply plain text.
const prefix = "michii:entries:v1:";

export function packEntries(entries: ProfileEntry[]) {
  const filled = entries.filter(entry => Object.values(entry).some(value => value.trim()));
  if (!filled.length) return "";
  const [first] = filled;
  if (filled.length === 1 && !first.title && !first.category && !first.git && !first.description.startsWith(prefix)) {
    return first.description;
  }
  return prefix + JSON.stringify(filled);
}

function parseEntries(value: string): ProfileEntry[] {
  return z.array(entrySchema).parse(JSON.parse(value.slice(prefix.length)));
}

export function unpackEntries(value: string): ProfileEntry[] {
  if (!value) return [];
  if (value.startsWith(prefix)) {
    try {
      return parseEntries(value);
    } catch {
      // A pre-existing free-text field may also begin with the version marker.
    }
  }
  return [{ ...blankEntry, description: value }];
}

export const profileEntries = z.string().trim().transform((value, ctx) => {
  try {
    if (!value.startsWith(prefix)) return long.parse(value);
    return packEntries(parseEntries(value));
  } catch (error) {
    ctx.addIssue({ code: "custom", message: error instanceof z.ZodError
      ? error.issues[0].message : "Dữ liệu hồ sơ không hợp lệ." });
    return z.NEVER;
  }
});
