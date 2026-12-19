import { expect, it } from "vitest";
import { arrangeExperienceTree, type ExperienceKind } from "@/shared/journey/ExperienceTree";

const node = (id: string, kind: ExperienceKind, createdAt: string) => ({ id, kind, createdAt, title: id });

it("adds each persisted activity in order and marks the latest event", () => {
  const result = arrangeExperienceTree([
    node("record", "growth", "2026-02-10"),
    node("cv", "cv", "2026-02-01"),
    node("change", "profile", "2026-02-08"),
  ]);
  expect(result.childrenByParent.get("origin")?.map(item => item.id)).toEqual(["cv"]);
  expect(result.childrenByParent.get("cv")?.map(item => item.id)).toEqual(["change"]);
  expect(result.childrenByParent.get("change")?.map(item => item.id)).toEqual(["record"]);
  expect(result.latest).toBe("record");
});

it("preserves parallel lessons and a later completion without duplicating either", () => {
  const result = arrangeExperienceTree([
    node("assessment", "assessment", "2026-02-01"),
    { ...node("html", "milestone", "2026-02-02"), batchId: "first" },
    { ...node("react", "milestone", "2026-02-02"), batchId: "first" },
    { ...node("completed-html", "completed", "2026-02-04"), parentId: "html" },
    node("profile", "profile", "2026-02-06"),
    { ...node("typescript", "milestone", "2026-02-07"), parentId: "completed-html" },
  ]);
  expect(result.childrenByParent.get("assessment")?.map(item => item.id)).toEqual(["html", "react"]);
  expect(result.childrenByParent.get("html")?.map(item => item.id)).toEqual(["completed-html"]);
  expect(result.childrenByParent.get("completed-html")?.map(item => item.id)).toEqual(["profile", "typescript"]);
  expect(result.latest).toBe("typescript");
});

it("keeps planned skills off the main path and places a finished skill after the latest main activity", () => {
  const learning = { dueDate: "2026-02-20" };
  const result = arrangeExperienceTree([
    node("first", "assessment", "2026-02-01"),
    { ...node("typescript", "milestone", "2026-02-02"), learning },
    node("practice", "growth", "2026-02-03"),
    { ...node("html-plan", "milestone", "2026-02-02"), learning: { ...learning, completionId: "completed-html" } },
    node("completed-html", "completed", "2026-02-04"),
    { ...node("react", "milestone", "2026-02-05"), learning },
  ]);
  expect(result.childrenByParent.get("first")?.map(item => item.id)).toEqual(["practice", "html-plan", "typescript"]);
  expect(result.childrenByParent.get("practice")?.map(item => item.id)).toEqual(["completed-html"]);
  expect(result.childrenByParent.get("completed-html")?.map(item => item.id)).toEqual(["react"]);
  expect(result.latestLearning).toBe("react");
  expect(result.latest).toBe("completed-html");
  expect(result.learningConnections).toEqual([{ from: "html-plan", to: "completed-html" }]);
});
