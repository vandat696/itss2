import { normalize, parseSlot, type Requirement } from "@/shared/matching/JobMatchingRules";
import { extractSkillsFromText } from "@/shared/matching/SkillDictionary";

export type Suggestion = Pick<Requirement, "kind" | "type" | "value"> & { sourceText: string; hint: string };
export type Extraction = {
  suggestions: Suggestion[];
  unparsed: string[];
  limited: boolean;
  sessionsPerWeek: number | null;
};

export type StructuredJdExtraction = Extraction & {
  sourceUrl: string | null;
  required: Suggestion[];
  preferred: Suggestion[];
  schedule: Suggestion[];
  needsConfirmation: Suggestion[];
  warnings: string[];
};

const plain = (text: string) => normalize(text).normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
const boundary = (pattern: string) => new RegExp(`(?<![\\p{L}\\p{N}_])(?:${pattern})(?![\\p{L}\\p{N}_])`, "giu");

const skills = [
  ["React Native", "react\\s+native"], ["JavaScript", "javascript"], ["TypeScript", "typescript"],
  ["Node.js", "node\\.?js"], ["Next.js", "next\\.?js"], ["React", "react(?:\\.?js)?"],
  ["Vue", "vue(?:\\.?js)?"], ["Angular", "angular"], ["Java", "java"], ["Python", "python"],
  ["C++", "c\\+\\+"], ["C#", "c#"], [".NET", "\\.net"], ["HTML", "html(?:5)?"], ["CSS", "css(?:3)?"],
  ["PostgreSQL", "postgres(?:ql)?"], ["MySQL", "mysql"], ["SQL", "sql"], ["GitHub", "github"], ["Git", "git"],
  ["Docker", "docker"], ["AWS", "aws"], ["Linux", "linux"], ["Figma", "figma"], ["Excel", "excel"],
  ["PLC", "plc"], ["Flutter", "flutter"], ["Kotlin", "kotlin"], ["Swift", "swift"],
  ["Mạng máy tính", "mang may tinh|computer networking"],
] as const;

const majors = [
  ["Công nghệ thông tin", "cong nghe thong tin|cntt|information technology|computer science"],
  ["Tự động hóa", "tu dong hoa|automation"],
  ["Khoa học dữ liệu", "khoa hoc du lieu|data science"],
  ["Kinh tế", "kinh te|economics"],
  ["Marketing", "marketing"],
  ["Thiết kế", "thiet ke|design"],
] as const;

const required = /bat buoc|yeu cau|toi thieu|it nhat|\bmust\b|\brequired\b|\bminimum\b|必須/;
const preferred = /uu tien|loi the|khuyen khich|preferred|nice.to.have|歓迎/;
const ambiguous =
  /\bhoac\b|\bor\b|mot trong|one of|any of|either|[a-z]\s*\/\s*[a-z]|khong (?:bat buoc|yeu cau|can|co|biet)|chua (?:biet|co)|not required|optional|without|不要|または/;
const headerPattern =
  /^(?:(?:yeu cau|dieu kien)(?: ung vien| tuyen dung)?(?: bat buoc)?|requirements?|must.have|bat buoc|uu tien|preferred|nice.to.have|必須|歓迎)\s*:?$/;
const ignoredHeader =
  /^(?:mo ta(?: cong viec)?|trach nhiem|quyen loi|phuc loi|responsibilities|benefits|about us)\s*:?$/;
const externalPreferred = /\b(?:prefer(?:red|ably)|nice[ -]to[ -]have|an advantage|a plus|bonus(?: points)?|desirable|a differentiator)\b|uu tien|loi the|歓迎/;
const externalRequired = /\b(?:must(?: have)?|required|mandatory|essential|minimum|at least)\b|bat buoc|toi thieu|it nhat|必須/;
const externalHeader = /^(?:(?:minimum|basic|required|essential|mandatory|preferred|desired) (?:qualifications|requirements|skills)|must[ -]have(?: skills)?|nice[ -]to[ -]have(?: skills)?|bonus(?: points)?)\s*:?$/;

function extractSessionsPerWeek(text: string): number | null {
  const normalized = plain(text);
  const match = /(?:toi thieu|it nhat|tu)?\s*([0-7])\s*(?:buoi|ca|ngay)\s*(?:\/|\s*moi\s*|\s*tren\s*)\s*tuan/.exec(
    normalized,
  );
  if (!match) return null;
  const count = Number(match[1]);
  return Number.isInteger(count) && count >= 0 && count <= 7 ? count : null;
}

/** Conservative local extraction. Every result stays a draft until reviewed. */
export function extractRequirements(text: string, options?: { external: boolean }): Extraction {
  const result: Extraction = {
    suggestions: [],
    unparsed: [],
    limited: false,
    sessionsPerWeek: extractSessionsPerWeek(text),
  };
  let section: Requirement["type"] = "UNCLEAR";
  let inDescription = false;
  const seen = new Set<string>();
  for (const raw of text.slice(0, 20_000).split(/\r?\n|[;；]/)) {
    const sourceText = raw.trim();
    if (!sourceText) continue;
    const content = sourceText.replace(/^[-*•\s]+/, "").trim();
    const line = plain(content);
    const isPreferred = (options?.external ? externalPreferred : preferred).test(line);
    const isRequired = (options?.external ? externalRequired : required).test(line);
    if (headerPattern.test(line) || (options?.external && externalHeader.test(line))) {
      section = isPreferred || (options?.external && /^desired /.test(line))
        ? "PREFERRED"
        : isRequired || (options?.external ? /^(?:basic |must[ -]have)/.test(line) : /requirements?/.test(line))
          ? "REQUIRED"
          : "UNCLEAR";
      inDescription = false;
      continue;
    }
    if (ignoredHeader.test(line)) {
      inDescription = true;
      section = "UNCLEAR";
      continue;
    }
    if (sourceText.length > 1000 || (inDescription && !isRequired && !isPreferred)) {
      result.unparsed.push(sourceText);
      continue;
    }
    const type = isPreferred ? "PREFERRED" : isRequired ? "REQUIRED" : section;
    const add = (
      kind: Suggestion["kind"],
      value: string,
      hint = "Kiểm tra nội dung và mức độ quan trọng trước khi xác nhận.",
      override = type,
    ) => {
      const key = `${kind}:${normalize(value)}:${override}`;
      if (seen.has(key)) return;
      seen.add(key);
      if (result.suggestions.length >= 30) {
        result.limited = true;
        if (!result.unparsed.includes(sourceText)) result.unparsed.push(sourceText);
        return;
      }
      result.suggestions.push({ kind, type: override, value, sourceText, hint });
    };
    const before = result.suggestions.length;
    const lineForAmbiguity = line.replace(/\b(?:buoi|ca|ngay|gio|sessions?|shifts?)\s*\/\s*(?:tuan|week)\b|\bci\s*\/\s*cd\b/g, "");
    const externalNegation = options?.external && /\b(?:not mandatory|not necessary|no experience|not essential|isn't required)\b/.test(line);
    if (externalNegation || ambiguous.test(lineForAmbiguity) || (isRequired && isPreferred)) {
      add(
        "OTHER",
        content.slice(0, 160),
        "Câu có lựa chọn, điều kiện gộp bắt buộc/ưu tiên hoặc không rõ mức độ. Được đánh dấu cần xác nhận kèm trích dẫn gốc.",
        "UNCLEAR",
      );
      continue;
    }
    // Skills with overlapping names are matched once: Java != JavaScript, React Native != React.
    const scopedExperience = options?.external && /\bexperience (?:in|with|using|working|developing)\b|kinh nghiem (?:lam|voi|ve)/.test(line);
    if (options?.external) {
      const duration = /\d+\s*\+?\s*(?:thang|months?|nam|years?)\b/.test(line);
      for (const skill of extractSkillsFromText(content)) add("SKILL", skill, undefined, scopedExperience && duration ? "UNCLEAR" : type);
    } else {
      const occupied: [number, number][] = [];
      for (const [value, pattern] of skills) {
        for (const match of line.matchAll(boundary(pattern))) {
          const start = match.index;
          const end = start + match[0].length;
          if (occupied.some(([a, b]) => start < b && end > a)) continue;
          occupied.push([start, end]);
          add("SKILL", value);
        }
      }
    }
    if (/chuyen nganh|nganh|sinh vien|major|degree|student|enrolled|studying/.test(line) &&
      !(options?.external && /\b(?:related|similar|relevant|equivalent) (?:field|discipline|major|degree)s?\b/.test(line))) {
      const found = majors.filter(([, pattern]) => boundary(pattern).test(line));
      if (found.length > 1) {
        add(
          "OTHER",
          content.slice(0, 160),
          "Có nhiều ngành được nhắc đến. Hãy xác nhận ngành nào được chấp nhận thay vì xem mọi ngành là bắt buộc.",
          "UNCLEAR",
        );
      } else if (found.length) {
        add("MAJOR", found[0][0], "Tên ngành đã được chuẩn hóa; hãy kiểm tra ngành tương đương trước khi xác nhận.");
      }
    }
    if (/kinh nghiem|experience/.test(line) && !scopedExperience) {
      const range =
        /\d\s*(?:-|–|den|to)\s*\d|toi da|khong qua|duoi|hon|tren|at most|maximum|less than|more than|\bover\b/.test(
          line,
        );
      const quantities = [...line.matchAll(/(\d+(?:[.,]\d+)?)\s*\+?\s*(thang|months?|nam|years?)(?![a-z])/g)];
      if (!range && quantities.length === 1) {
        const amount = Number(quantities[0][1].replace(",", ".")) * (/nam|year/.test(quantities[0][2]) ? 12 : 1);
        if (Number.isInteger(amount) && amount >= 0 && amount <= 999) {
          add(
            "EXPERIENCE",
            String(amount),
            "Số năm được đổi sang tháng. Hãy kiểm tra đây là mức tối thiểu nhà tuyển dụng yêu cầu.",
          );
        } else {
          add("OTHER", content.slice(0, 160), "Chưa chuyển được kinh nghiệm thành số tháng để đối chiếu.", "UNCLEAR");
        }
      } else {
        add("OTHER", content.slice(0, 160), "Kinh nghiệm chưa có mức tối thiểu rõ ràng; giữ lại để hỏi thêm.", "UNCLEAR");
      }
    }
    const sessionMatches = [
      ...line.matchAll(/(\d+)\s*(?:buoi|sessions?|shifts?)\s*(?:\/|moi|mot|per|a)\s*(?:tuan|week)\b/g),
    ];
    const sessionText = /(?:buoi|sessions?|shifts?)\s*(?:\/|moi|mot|per|a)\s*(?:tuan|week)\b/.test(line);
    if (sessionText) {
      const count = sessionMatches[0]?.[1];
      const uncertain =
        /\d\s*(?:-|–|den|to)\s*\d|toi da|khong qua|duoi|hon|tren|at most|maximum|more than|less than|linh hoat|flexible/.test(
          line,
        );
      if (count && /^[1-7]$/.test(count) && sessionMatches.length === 1 && !uncertain) {
        add("SESSIONS", count, "Kiểm tra số buổi tối thiểu mỗi tuần và khả năng sắp xếp ca.");
      } else {
        add("SESSIONS", content.slice(0, 160), "Số buổi mỗi tuần chưa rõ; hãy hỏi nhà tuyển dụng.", "UNCLEAR");
      }
    }
    if (
      /thu\s*[2-7]|chu nhat|monday|tuesday|wednesday|thursday|friday|saturday|sunday|lich|ca lam|gio\/tuan|schedule|working hours/.test(
        line,
      )
    ) {
      const ranges = [
        ...line.matchAll(/(\d{1,2})(?::(\d{2})|h(\d{2})?)\s*(?:-|–|—|den|to)\s*(\d{1,2})(?::(\d{2})|h(\d{2})?)/g),
      ];
      const dayNames = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
      let dayNumbers = [...line.matchAll(/thu\s*([2-7])/g)].map((match) => Number(match[1]));
      if (/chu nhat/.test(line)) dayNumbers.push(8);
      dayNames.forEach((name, index) => {
        if (line.includes(name)) dayNumbers.push(index + 2);
      });
      const dayRange = /thu\s*([2-7])\s*(?:-|–|den)\s*(?:thu\s*)?([2-7])/.exec(line);
      if (dayRange && Number(dayRange[1]) <= Number(dayRange[2])) {
        dayNumbers = Array.from(
          { length: Number(dayRange[2]) - Number(dayRange[1]) + 1 },
          (_, index) => Number(dayRange[1]) + index,
        );
      }
      const compactDays = /thu\s*[2-7]\s*[,/]\s*[2-8]/.test(line);
      const englishRange = /(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\s*(?:-|to)/.test(line);
      const times = ranges.map(
        (match) =>
          `${match[1].padStart(2, "0")}:${match[2] ?? match[3] ?? "00"}-${match[4].padStart(2, "0")}:${match[5] ?? match[6] ?? "00"}`,
      );
      const ambiguousPairing = new Set(dayNumbers).size > 1 && times.length > 1;
      const reverseDays = dayRange && Number(dayRange[1]) > Number(dayRange[2]);
      const foreignZone = /utc|gmt|jst|日本時間/.test(line);
      if (
        dayNumbers.length &&
        times.length &&
        !compactDays &&
        !englishRange &&
        !ambiguousPairing &&
        !reverseDays &&
        !foreignZone &&
        times.every((time) => parseSlot(`2 ${time}`))
      ) {
        for (const day of new Set(dayNumbers)) {
          for (const time of times) {
            add(
              "AVAILABILITY",
              `${day} ${time}`,
              "Lịch được tách theo ngày. Hãy xác nhận tất cả khoảng giờ đều cần đáp ứng.",
            );
          }
        }
      } else if (!sessionText || dayNumbers.length || times.length || /linh hoat|flexible/.test(line)) {
        add(
          "AVAILABILITY",
          content.slice(0, 160),
          "Lịch chưa đủ rõ để đối chiếu theo ngày và giờ; hãy hỏi nhà tuyển dụng.",
          "UNCLEAR",
        );
      }
    }
    if (result.suggestions.length === before && !result.unparsed.includes(sourceText)) {
      result.unparsed.push(sourceText);
    }
  }
  if (text.length > 20_000) result.limited = true;
  return result;
}

export function extractStructuredJd(text: string, sourceUrl?: string | null): StructuredJdExtraction {
  const base = extractRequirements(text);
  const warnings: string[] = [];

  const requiredItems = base.suggestions.filter(
    (item) => item.type === "REQUIRED" && item.kind !== "AVAILABILITY" && item.kind !== "SESSIONS",
  );
  const preferredItems = base.suggestions.filter(
    (item) => item.type === "PREFERRED" && item.kind !== "AVAILABILITY" && item.kind !== "SESSIONS",
  );
  const scheduleItems = base.suggestions.filter((item) => item.kind === "AVAILABILITY" || item.kind === "SESSIONS");
  const needsConfirmation = base.suggestions.filter((item) => item.type === "UNCLEAR");

  if (!scheduleItems.length && base.sessionsPerWeek === null) {
    warnings.push("Chưa thấy thông tin lịch làm việc rõ ràng trong JD — cần xác nhận với doanh nghiệp.");
  }
  if (needsConfirmation.length > 0) {
    warnings.push(
      `Có ${needsConfirmation.length} điều kiện mơ hồ hoặc gộp bắt buộc/ưu tiên được đánh dấu "Cần xác nhận" kèm đoạn văn bản gốc.`,
    );
  }

  return {
    ...base,
    sourceUrl: sourceUrl?.trim() || null,
    required: requiredItems,
    preferred: preferredItems,
    schedule: scheduleItems,
    needsConfirmation,
    warnings,
  };
}
