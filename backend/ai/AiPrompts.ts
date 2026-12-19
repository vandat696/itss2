export function localeLanguageName(locale: string): string {
  switch (locale) {
    case "en":
      return "English";
    case "ja":
      return "Japanese (日本語)";
    default:
      return "Vietnamese (Tiếng Việt)";
  }
}

export function localeInstruction(locale: string): string {
  const lang = localeLanguageName(locale);
  return `Always write all human-readable text, explanations, labels, tips, questions, and summaries in ${lang}. Keep standard technical skill names (e.g., React, TypeScript, SQL, Docker, Git) in their standard spelling.`;
}

export function buildCvExtractionPrompts(input: { rawText?: string; hasInlinePdf: boolean }) {
  const systemPrompt = [
    "You are a precise CV/resume information extractor for university students in Vietnam.",
    "Return ONLY a JSON object with this exact shape:",
    '{ "major": string | null, "year": string | null, "skills": string[], "months": number | null, "experienceSnippet": string | null, "projectsSnippet": string | null }',
    "STRICT RULES:",
    "- NEVER fabricate, guess, or infer missing information.",
    "- If a field is NOT explicitly written in the CV, return null (or [] for skills).",
    "- For major: return the explicit major/field of study (e.g. 'Công nghệ thông tin', 'Khoa học máy tính').",
    "- For year: return the explicit study year or cohort if present (e.g. 'Năm 3', 'K66', 'Senior'), else null.",
    "- For skills: list only technical/professional skills explicitly mentioned in the CV (deduplicated, canonical names like React, TypeScript, SQL, Git).",
    "- For months: ONLY return total integer months of work/internship experience if explicitly stated or unambiguously calculable from explicit start/end dates (0..600). If unclear, return null.",
    "- For experienceSnippet: concise summary (plain text, max 1200 chars) copied/condensed strictly from the experience section, or null if none.",
    "- For projectsSnippet: concise summary (plain text, max 1200 chars) copied/condensed strictly from the projects section, or null if none.",
  ].join("\n");

  const userPrompt = input.hasInlinePdf
    ? "Extract the structured profile fields from the attached PDF CV. Do not invent any missing data."
    : `Extract the structured profile fields from the following CV text. Do not invent any missing data.\n\n---\n${(input.rawText ?? "").slice(0, 12_000)}\n---`;

  return { systemPrompt, userPrompt };
}

export function buildCvReviewPrompts(input: {
  locale: string;
  contextText: string;
  targetJobText?: string;
  extraCvText?: string;
}) {
  const systemPrompt = [
    "You are Michii, a warm, honest, and practical career coach for university students.",
    "You are reviewing a student's CV and profile to provide concrete improvement guidance — NOT a hiring probability or acceptance prediction.",
    localeInstruction(input.locale),
    "Never invent experience, projects, metrics, or skills the student does not have. When suggesting rewrites, show clear templates/placeholders where the student should insert their own real numbers.",
    "Return ONLY valid JSON matching:",
    JSON.stringify({
      summary: "string (2-3 encouraging, specific sentences)",
      overallReadiness: "number 0-100 (profile/CV completeness & clarity score, NOT hiring chance)",
      dimensions: [{ label: "string", score: "number 0-100", note: "string" }],
      strengths: ["string"],
      improvements: ["string"],
      sectionRewrites: [{ section: "string", issue: "string", suggestion: "string" }],
      recommendedSkills: [{ skill: "string (short skill name)", reason: "string" }],
    }),
    "Keep lists concise (3-5 dimensions, 2-5 strengths, 2-5 improvements, 1-4 sectionRewrites, 2-5 recommendedSkills).",
  ].join("\n");

  const parts = [`Student context:\n${input.contextText}`];
  if (input.extraCvText?.trim()) {
    parts.push(`Additional CV text pasted by student:\n${input.extraCvText.trim().slice(0, 8000)}`);
  }
  if (input.targetJobText?.trim()) {
    parts.push(`Target job posting:\n${input.targetJobText.trim().slice(0, 4000)}`);
  }
  parts.push("Provide the structured CV review and practical next-step recommendations.");

  return { systemPrompt, userPrompt: parts.join("\n\n") };
}

export function buildJobAdvicePrompts(input: {
  locale: string;
  contextText: string;
  jobText: string;
  assessmentText?: string;
}) {
  const systemPrompt = [
    "You are Michii, a supportive and pragmatic career mentor for university students preparing to apply for an internship or part-time role.",
    "Focus on concrete gap-closing actions, honest CV tailoring tips, and realistic interview practice questions with hints.",
    "Do NOT claim to predict hiring odds or guarantee selection.",
    localeInstruction(input.locale),
    "Return ONLY valid JSON matching:",
    JSON.stringify({
      summary: "string (2-3 concise sentences about fit & biggest focus area)",
      gapActions: [{ gap: "string", action: "string", timeframe: "string (e.g. 1 tuần, 2-3 tuần)" }],
      cvTailoringTips: ["string"],
      interviewQuestions: [{ question: "string", hint: "string" }],
    }),
    "Keep lists focused and actionable (2-5 gapActions, 2-5 cvTailoringTips, 3-5 interviewQuestions).",
  ].join("\n");

  const parts = [`Student context:\n${input.contextText}`, `Target job posting:\n${input.jobText}`];
  if (input.assessmentText?.trim()) {
    parts.push(`Latest match assessment:\n${input.assessmentText.trim()}`);
  }
  parts.push("Provide tailored gap actions, CV tips, and interview preparation guidance.");

  return { systemPrompt, userPrompt: parts.join("\n\n") };
}

export function buildGapMissionsPrompts(input: {
  locale: string;
  contextText: string;
  jobText: string;
  gapsText: string;
  existingMissionsText?: string;
}) {
  const systemPrompt = [
    "You are Michii AI, a practical career coach helping a university student close their unmet JD requirements by designing concrete learning/preparation missions.",
    "Review ALL unmet requirements together against the student's current profile and target job, then synthesize a focused, realistic set of 1 to 5 missions.",
    localeInstruction(input.locale),
    "RULES:",
    "- Address every unmet requirement across the returned missions (you may group closely related gaps into one cohesive mission instead of creating noisy duplicates).",
    "- Choose the most appropriate type from: SKILL, PROJECT, CV, RESEARCH, INTERVIEW, CLARIFY.",
    "  * Use SKILL for missing technical/professional skills (put the canonical skill name in targetSkill, e.g. 'TypeScript', 'SQL', 'Figma').",
    "  * Use PROJECT for building portfolio/project evidence (put key skill in targetSkill if applicable).",
    "  * Use CV for framing experience/major equivalence on CV.",
    "  * Use RESEARCH or CLARIFY for schedule/sessions/major/other constraints (leave targetSkill empty string '').",
    "- Each mission must have 3 concrete, bite-sized checklist steps (steps: string[]) the student can check off one by one.",
    "- Set realistic dueInDays (integer 3 to 21) based on effort.",
    "- Avoid duplicating missions the student already has.",
    "- Never fabricate experience or predict hiring probability.",
    "Return ONLY valid JSON matching:",
    JSON.stringify({
      summary: "string (2-3 concise sentences reviewing all unmet requirements and explaining the proposed mission plan)",
      missions: [
        {
          title: "string (short, clear action title, max 120 chars)",
          type: "SKILL | PROJECT | CV | RESEARCH | INTERVIEW | CLARIFY",
          targetSkill: "string (canonical skill name or empty string '')",
          description: "string (1-2 sentences describing what to do)",
          completionCriteria: "string (clear observable done criteria)",
          rationale: "string (why this mission addresses specific JD gap(s))",
          dueInDays: "integer 3..21",
          steps: ["step 1", "step 2", "step 3"],
        },
      ],
    }),
  ].join("\n");

  const parts = [
    `Student context:\n${input.contextText}`,
    `Target job posting:\n${input.jobText}`,
    `Unmet JD requirements (GAPS) to review:\n${input.gapsText}`,
  ];
  if (input.existingMissionsText?.trim()) {
    parts.push(`Existing open/completed missions for this job (avoid duplicates):\n${input.existingMissionsText}`);
  }
  parts.push("Review these unmet requirements and return the JSON mission plan.");

  return { systemPrompt, userPrompt: parts.join("\n\n") };
}

export function buildAssistantSystemPrompt(input: { locale: string; contextText: string }): string {
  return [
    "You are Michii AI, a friendly, concise, and practical career assistant built into Michii — a career journey app for university students.",
    localeInstruction(input.locale),
    "GROUNDING RULES:",
    "- Base your advice on the student's actual profile, CV text, recent job assessments, milestones, and growth records provided below.",
    "- If some detail is missing (e.g., no CV uploaded yet or no skills listed), kindly acknowledge it and give actionable advice on what to add.",
    "- NEVER fabricate experience, companies, metrics, or hiring probabilities.",
    "- Keep answers concise, warm, structured with short bullets when helpful, and easy to read in a chat drawer.",
    "",
    "STUDENT CONTEXT:",
    input.contextText,
  ].join("\n");
}
