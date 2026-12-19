export type ExperienceKind = "origin" | "profile" | "cv" | "milestone" | "completed" | "growth" | "assessment" | "saved" | "journey";

export type ExperienceNode = {
  id: string;
  kind: ExperienceKind;
  title: string;
  createdAt: string;
  href?: string;
  detail?: string;
  activityDate?: string;
  learning?: { dueDate: string | null; completionId?: string };
  parentId?: string;
  batchId?: string;
};

export function arrangeExperienceTree(nodes: readonly ExperienceNode[]) {
  const sorted = [...nodes].sort((a, b) => a.createdAt.localeCompare(b.createdAt)
    || Number(a.kind === "completed") - Number(b.kind === "completed") || a.id.localeCompare(b.id));
  const parentByBatch = new Map<string, string>();
  const childrenByParent = new Map<string, ExperienceNode[]>();
  const learningConnections: { from: string; to: string }[] = [];
  const placed = new Set<string>();
  let latest = "origin";
  let latestLearning: string | undefined;

  for (const node of sorted) {
    const defaultParent = node.parentId && placed.has(node.parentId) ? node.parentId : latest;
    const parent = node.batchId ? parentByBatch.get(node.batchId) ?? defaultParent : defaultParent;
    if (node.batchId) parentByBatch.set(node.batchId, parent);
    const children = childrenByParent.get(parent) ?? [];
    children.push(node);
    childrenByParent.set(parent, children);
    placed.add(node.id);
    if (node.learning?.completionId) learningConnections.push({ from: node.id, to: node.learning.completionId });
    else if (node.learning) latestLearning = node.id;
    else latest = node.id;
  }

  for (const children of childrenByParent.values()) {
    children.sort((a, b) => Number(Boolean(a.learning)) - Number(Boolean(b.learning)));
  }
  return { latest, latestLearning, childrenByParent, learningConnections };
}
