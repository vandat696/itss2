import type { Item, Outcome, Requirement, Slot } from "@/shared/matching/JobMatchingRules";
import type { MilestoneType } from "@/shared/milestones/MilestoneRules";

export type ScheduleStatus = "COMPATIBLE" | "CONFLICT" | "NEEDS_CONFIRMATION";

export type ScheduleConflictItem = {
  kind: "CLASS_OVERLAP" | "OUTSIDE_AVAILABILITY" | "INSUFFICIENT_SESSIONS" | "MISSING_SCHEDULE";
  day?: number;
  jobSlot?: string;
  profileSlot?: string;
  reason: string;
};

export type ScheduleConflictReport = {
  status: ScheduleStatus;
  summary: string;
  conflicts: ScheduleConflictItem[];
};

export type UnifiedProfileInput = {
  major: string;
  year: string;
  skills: string[];
  experience: string;
  months: number | null;
  projects: string;
  availability: Slot[];
  classSchedule: Slot[];
  weeklySessions: number | null;
};

export type BaselineSnapshotData = {
  skillRatings?: import("@/shared/profile/SkillRatings").Rating[];
  id: string;
  profileId: string;
  major: string;
  year: string;
  skills: string[];
  experience: string;
  months: number | null;
  projects: string;
  availability: Slot[];
  classSchedule: Slot[];
  weeklySessions: number | null;
  hasCv: boolean;
  createdAt: Date;
};

export type CvExtractionResult = {
  status: "EXTRACTED" | "NEEDS_MANUAL";
  fileName: string;
  fileType: "pdf" | "docx";
  warnings: string[];
  extracted: {
    major?: string;
    year?: string;
    skills: string[];
    months?: number | null;
    experienceSnippet?: string;
    projectsSnippet?: string;
  };
  rawTextLength: number;
  usedAi?: boolean;
  rawTextPreview?: string;
};

export type EvaluationApiResult = {
  assessmentId: string;
  jobId: string;
  percent: number | null;
  statusLabel: string;
  assessedCount: number;
  totalCount: number;
  strengths: Item[];
  gaps: Item[];
  needsConfirmation: Item[];
  missingSkills: string[];
  scheduleReport: ScheduleConflictReport;
  items: Item[];
  createdAt: string;
};

export type JobRecommendationItem = {
  jobId: string;
  title: string;
  company: string;
  major: string;
  type: "INTERNSHIP" | "PART_TIME";
  schedule: string;
  sample: boolean;
  confirmedAt: Date | null;
  percent: number | null;
  assessedCount: number;
  totalCount: number;
  reasons: string[];
  missingSkills: string[];
  scheduleReport: ScheduleConflictReport;
};

export type JobRecommendationGroups = {
  ranked: JobRecommendationItem[];
  undetermined: JobRecommendationItem[];
};

export type AssessmentCriterionChange = {
  id: string;
  label: string;
  kind: Requirement["kind"];
  previous: Outcome | "NEW";
  current: Outcome | "REMOVED";
};

export type AssessmentDiff = {
  previousId: string;
  currentId: string;
  previousDate: Date;
  currentDate: Date;
  previousPercent: number | null;
  currentPercent: number | null;
  percentDelta: number | null;
  newlyMet: AssessmentCriterionChange[];
  newlyGapped: AssessmentCriterionChange[];
  resolvedUnknowns: AssessmentCriterionChange[];
  otherChanges: AssessmentCriterionChange[];
  summary: string;
};

export type GoalCandidate = {
  key: string;
  title: string;
  type: MilestoneType;
  targetSkill: string;
  rationale: string;
  completionCriteria: string;
  description: string;
  suggestedDueDate: string;
  jobId: string;
};

export type GrowthRecordData = {
  id: string;
  title: string;
  knowledge: string;
  skillsGained: string[];
  experienceGained: string;
  projectsGained?: string;
  evidenceUrl: string | null;
  achievedOn: string;
  milestoneId?: string | null;
  jobId?: string | null;
  job?: { id: string; title: string; company: string } | null;
  milestone?: { id: string; title: string; successCriteria: string } | null;
  createdAt?: Date;
};

export type GrowthProgressSummary = {
  hasBaseline: boolean;
  baselineDate: Date | null;
  baselineSkills: string[];
  currentSkills: string[];
  newlyAcquiredSkills: string[];
  practicedSkills: string[];
  baselineMonths: number | null;
  currentMonths: number | null;
  monthsDelta: number | null;
  milestonesTotal: number;
  milestonesCompleted: number;
  milestoneCompletionPercent: number;
  growthRecordCount: number;
  nextImprovements: string[];
};
