import type { Item, Outcome, Requirement, Slot } from "@/shared/matching/JobMatchingRules";
import type { MilestoneType } from "@/shared/milestones/MilestoneRules";

export const PLAN_VARIANT = "B" as const;
export const PLAN_B_PROFILE_ID = "student-plan-b" as const;
export const PLAN_B_STORAGE_PREFIX = "michii_plan_b:" as const;
export const SHARED_PLAN_VARIANT = "SHARED" as const;

export type PlanVariant = "A" | "B" | "SHARED";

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

export type PlanBProfileInput = {
  major: string;
  year: string;
  skills: string[];
  experience: string;
  months: number | null;
  projects: string;
  availability: Slot[];
  classSchedule: Slot[];
  sessionsPerWeek: number | null;
};

export type BaselineSnapshotData = {
  id: string;
  profileId: string;
  major: string;
  year: string;
  skills: string[];
  experience: string;
  months: number | null;
  projects: string;
  sessionsPerWeek: number | null;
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
    skills: string[];
    months?: number | null;
    experienceSnippet?: string;
    projectsSnippet?: string;
  };
  rawTextLength: number;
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
  evidenceUrl: string | null;
  achievedOn: string;
  milestoneId: string | null;
  jobId: string | null;
  jobTitle?: string | null;
  createdAt: Date;
};

export type GrowthProgressSummary = {
  hasBaseline: boolean;
  baselineDate: Date | null;
  baselineSkills: string[];
  currentSkills: string[];
  newlyAcquiredSkills: string[];
  baselineMonths: number | null;
  currentMonths: number | null;
  monthsDelta: number | null;
  milestonesTotal: number;
  milestonesCompleted: number;
  milestoneCompletionPercent: number;
  growthRecordCount: number;
  nextImprovements: string[];
};
