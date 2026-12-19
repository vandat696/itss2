import { normalize } from "@/shared/matching/JobMatchingRules";
import { calendarToday } from "@/shared/milestones/MilestoneRules";
import { addCalendarDays } from "@/shared/milestones/GoalSuggestionEngine";
import { readLevel } from "@/shared/milestones/Level";

type Task = {
  learningDraft: unknown;
  createdAt: Date;
  completedAt: Date | null;
  dueDate: string | null;
};

export function taskStatistics(tasks: Task[], today = calendarToday()) {
  const week = Array.from({ length: 7 }, (_, index) => ({
    date: addCalendarDays(today, index - 6), accepted: 0, completed: 0,
  }));
  const byDay = new Map(week.map(day => [day.date, day]));
  let accepted = 0;
  let completed = 0;
  let overdue = 0;
  for (const task of tasks) {
    const level = readLevel(task.learningDraft);
    if (!level) continue;
    accepted++;
    const date = level.acceptedAt ? new Date(level.acceptedAt) : task.createdAt;
    const start = byDay.get(calendarToday(Number.isNaN(date.getTime()) ? task.createdAt : date));
    if (start) start.accepted++;
    if (task.completedAt) {
      completed++;
      const end = byDay.get(calendarToday(task.completedAt));
      if (end) end.completed++;
    } else if (task.dueDate && task.dueDate < today) {
      overdue++;
    }
  }
  return { week, accepted, completed, overdue, active: accepted - completed - overdue };
}

export function newSkills(skills: string[], initialSkills: string[]) {
  const original = new Set(initialSkills.map(normalize));
  const unique = new Map(skills.map((skill) => [normalize(skill), skill]));
  return [...unique.entries()].filter(([key]) => key && !original.has(key)).map(([, skill]) => skill);
}

export function progressMetrics(skills: string[], initialSkills: string[], milestones: { status: string }[], cvCount: number) {
  const added = newSkills(skills, initialSkills).length;
  const completed = milestones.filter((item) => item.status === "COMPLETED").length;
  const progress = milestones.length ? Math.round(completed * 100 / milestones.length) : 0;
  return { added, completed, progress, cvUpdates: Math.max(0, cvCount - 1) };
}
