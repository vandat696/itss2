export const plainText = (text: string) =>
  text.trim().normalize("NFC").toLocaleLowerCase("vi").normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");

export const skillDictionary: ReadonlyArray<{ canonical: string; aliases: string[]; pattern: string }> = [
  { canonical: "React Native", aliases: ["react native", "react-native"], pattern: "react[\\s-]+native" },
  { canonical: "JavaScript", aliases: ["javascript", "js", "es6", "ecmascript"], pattern: "javascript|\\bjs\\b|es6" },
  { canonical: "TypeScript", aliases: ["typescript", "ts"], pattern: "typescript|\\bts\\b" },
  { canonical: "Node.js", aliases: ["node.js", "nodejs", "node js", "node"], pattern: "node(?:\\.?js|\\s+js)" },
  { canonical: "Next.js", aliases: ["next.js", "nextjs", "next js"], pattern: "next(?:\\.?js|\\s+js)" },
  { canonical: "React", aliases: ["react", "reactjs", "react.js", "react js"], pattern: "react(?:\\.?js|\\s+js)?" },
  { canonical: "Vue", aliases: ["vue", "vuejs", "vue.js"], pattern: "vue(?:\\.?js)?" },
  { canonical: "Angular", aliases: ["angular", "angularjs"], pattern: "angular(?:js)?" },
  { canonical: "Java", aliases: ["java", "core java"], pattern: "java" },
  { canonical: "Python", aliases: ["python", "python3", "py"], pattern: "python3?" },
  { canonical: "C++", aliases: ["c++", "cpp"], pattern: "c\\+\\+|cpp" },
  { canonical: "C#", aliases: ["c#", "csharp"], pattern: "c#|csharp" },
  { canonical: ".NET", aliases: [".net", "dotnet", "asp.net"], pattern: "(?:asp)?\\.net|dotnet" },
  { canonical: "HTML", aliases: ["html", "html5"], pattern: "html5?" },
  { canonical: "CSS", aliases: ["css", "css3"], pattern: "css3?" },
  { canonical: "Tailwind CSS", aliases: ["tailwind", "tailwindcss", "tailwind css"], pattern: "tailwind(?:\\s*css)?" },
  { canonical: "PostgreSQL", aliases: ["postgresql", "postgres", "psql"], pattern: "postgres(?:ql)?" },
  { canonical: "MySQL", aliases: ["mysql"], pattern: "mysql" },
  { canonical: "MongoDB", aliases: ["mongodb", "mongo"], pattern: "mongo(?:db)?" },
  { canonical: "SQL", aliases: ["sql"], pattern: "sql" },
  { canonical: "GitHub", aliases: ["github"], pattern: "github" },
  { canonical: "Git", aliases: ["git"], pattern: "git" },
  { canonical: "Docker", aliases: ["docker"], pattern: "docker" },
  { canonical: "AWS", aliases: ["aws", "amazon web services"], pattern: "aws|amazon web services" },
  { canonical: "Linux", aliases: ["linux", "ubuntu"], pattern: "linux|ubuntu" },
  { canonical: "Figma", aliases: ["figma"], pattern: "figma" },
  { canonical: "Excel", aliases: ["excel", "ms excel", "microsoft excel"], pattern: "(?:ms\\s+|microsoft\\s+)?excel" },
  { canonical: "Microsoft Office", aliases: ["microsoft office", "ms office"], pattern: "(?:microsoft|ms)\\s+office" },
  { canonical: "PowerPoint", aliases: ["powerpoint", "ms powerpoint", "microsoft powerpoint"], pattern: "power\\s*point" },
  { canonical: "Power BI", aliases: ["power bi", "powerbi"], pattern: "power\\s*bi" },
  { canonical: "Jenkins", aliases: ["jenkins"], pattern: "jenkins" },
  { canonical: "CI/CD", aliases: ["ci/cd", "ci cd"], pattern: "ci\\s*[/ -]\\s*cd" },
  { canonical: "Jira", aliases: ["jira"], pattern: "jira" },
  { canonical: "MATLAB", aliases: ["matlab"], pattern: "matlab" },
  { canonical: "PLC", aliases: ["plc"], pattern: "plc" },
  { canonical: "Flutter", aliases: ["flutter"], pattern: "flutter" },
  { canonical: "Kotlin", aliases: ["kotlin"], pattern: "kotlin" },
  { canonical: "Swift", aliases: ["swift"], pattern: "swift" },
  { canonical: "REST API", aliases: ["rest api", "restful", "restful api"], pattern: "rest(?:ful)?\\s*api" },
  {
    canonical: "Mạng máy tính",
    aliases: ["mang may tinh", "computer networking", "networking", "ccna"],
    pattern: "mang may tinh|computer networking|networking|ccna",
  },
];

export const majorDictionary: ReadonlyArray<{ canonical: string; aliases: string[]; pattern: string }> = [
  {
    canonical: "Công nghệ thông tin",
    aliases: [
      "cong nghe thong tin",
      "cntt",
      "it",
      "information technology",
      "computer science",
      "khoa hoc may tinh",
      "ky thuat phan mem",
      "software engineering",
    ],
    pattern:
      "cong nghe thong tin|cntt|information technology|computer science|khoa hoc may tinh|ky thuat phan mem|software engineering",
  },
  {
    canonical: "ICT",
    aliases: ["ict", "truyen thong va mang may tinh"],
    pattern: "\\bict\\b|truyen thong va mang may tinh",
  },
  {
    canonical: "Tự động hóa",
    aliases: ["tu dong hoa", "automation", "ky thuat dieu khien va tu dong hoa"],
    pattern: "tu dong hoa|automation|dieu khien va tu dong hoa",
  },
  {
    canonical: "Khoa học dữ liệu",
    aliases: ["khoa hoc du lieu", "data science", "phan tich du lieu", "data analytics"],
    pattern: "khoa hoc du lieu|data science|phan tich du lieu|data analytics",
  },
  {
    canonical: "Kinh tế",
    aliases: ["kinh te", "economics", "quan tri kinh doanh"],
    pattern: "kinh te|economics|quan tri kinh doanh",
  },
  {
    canonical: "Marketing",
    aliases: ["marketing", "digital marketing"],
    pattern: "(?:digital\\s+)?marketing",
  },
  {
    canonical: "Thiết kế",
    aliases: ["thiet ke", "thiet ke do hoa", "design", "ui/ux"],
    pattern: "thiet ke(?: do hoa)?|design",
  },
];

const skillAliasMap = new Map<string, string>();
for (const entry of skillDictionary) {
  skillAliasMap.set(plainText(entry.canonical), entry.canonical);
  for (const alias of entry.aliases) {
    skillAliasMap.set(plainText(alias), entry.canonical);
  }
}

const majorAliasMap = new Map<string, string>();
for (const entry of majorDictionary) {
  majorAliasMap.set(plainText(entry.canonical), entry.canonical);
  for (const alias of entry.aliases) {
    majorAliasMap.set(plainText(alias), entry.canonical);
  }
}

const boundary = (pattern: string) => new RegExp(`(?<![\\p{L}\\p{N}_])(?:${pattern})(?![\\p{L}\\p{N}_])`, "giu");

export function canonicalSkill(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  return skillAliasMap.get(plainText(trimmed)) ?? trimmed;
}

export function canonicalMajor(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  return majorAliasMap.get(plainText(trimmed)) ?? trimmed;
}

export function dedupeCanonicalSkills(values: string[]): string[] {
  const seen = new Map<string, string>();
  for (const value of values) {
    const canonical = canonicalSkill(value);
    if (!canonical) continue;
    const key = plainText(canonical);
    if (!seen.has(key)) seen.set(key, canonical);
  }
  return [...seen.values()];
}

export function extractSkillsFromText(rawText: string): string[] {
  const text = plainText(rawText);
  const occupied: [number, number][] = [];
  const found: string[] = [];
  for (const entry of skillDictionary) {
    for (const match of text.matchAll(boundary(entry.pattern))) {
      const start = match.index;
      const end = start + match[0].length;
      if (occupied.some(([a, b]) => start < b && end > a)) continue;
      occupied.push([start, end]);
      found.push(entry.canonical);
    }
  }
  return dedupeCanonicalSkills(found);
}

export function extractMajorFromText(rawText: string): string | undefined {
  const text = plainText(rawText);
  for (const entry of majorDictionary) {
    if (boundary(entry.pattern).test(text)) {
      return entry.canonical;
    }
  }
  return undefined;
}
