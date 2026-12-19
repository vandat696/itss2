export type CvDraft = { major?: string; year?: string; skills?: string; months?: string; experience?: string; projects?: string };

const sections: [keyof CvDraft, RegExp][] = [
  ["major", /^(?:chuyên ngành|ngành học|major|field of study)(?:\s*[:：]\s*(.*))?$/iu],
  ["skills", /^(?:(?:kỹ năng|skills)(?: (?:chuyên môn|kỹ thuật|technical))?|technical skills)(?:\s*[:：]\s*(.*))?$/iu],
  ["experience", /^(?:kinh nghiệm(?: làm việc)?|(?:work |professional )?experience)(?:\s*[:：]\s*(.*))?$/iu],
  ["projects", /^(?:dự án(?: cá nhân)?|(?:personal )?projects)(?:\s*[:：]\s*(.*))?$/iu],
];
const otherSection = /^(?:học vấn|education|chứng chỉ|certifications?|achievements?|thành tích|contact|liên hệ|objective|mục tiêu|summary|giới thiệu|languages?|ngoại ngữ|references?|sở thích|awards?|interests?|activities|hoạt động)(?:\s*[:：].*)?$/iu;

export function extractCvDraft(text: string): CvDraft {
  const parts: Partial<Record<keyof CvDraft, string[]>> = {};
  let section: keyof CvDraft | undefined;
  for (const raw of text.normalize("NFC").split(/\r?\n/)) {
    const line = raw.trim().replace(/^[-•▪]\s*/, "");
    if (!line) continue;
    const header = sections.map(([key, pattern]) => ({ key, match: pattern.exec(line) })).find(({ match }) => match);
    if (header) {
      section = header.key;
      if (header.match?.[1]) (parts[section] ??= []).push(header.match[1]);
    } else if (otherSection.test(line)) {
      section = undefined;
    } else if (section && (section !== "major" || !parts.major?.length)) {
      (parts[section] ??= []).push(line);
    }
  }
  const draft: CvDraft = {};
  if (parts.major?.length) draft.major = parts.major[0].slice(0, 160);
  if (parts.skills?.length) {
    const skills = parts.skills.join(",").split(/[,;|•]/).map((part) => part.trim()).filter((part) => part && part.length <= 160);
    if (skills.length) draft.skills = skills.slice(0, 60).join(", ");
  }
  if (parts.experience?.length) draft.experience = parts.experience.join("\n").slice(0, 4000);
  if (parts.projects?.length) draft.projects = parts.projects.join("\n").slice(0, 4000);
  return draft;
}
