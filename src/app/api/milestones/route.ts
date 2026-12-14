import { db } from "@/backend/database/PrismaClient";
import { handleApi, json, readJson } from "@/backend/http/JsonApi";
import { milestoneInclude, writeMilestone } from "@/backend/milestones/MilestoneService";

export const GET = () => handleApi(async () => json(await db.milestone.findMany({ include: milestoneInclude, orderBy: { createdAt: "desc" } })));
export const POST = (request: Request) => handleApi(async () => json(await writeMilestone("", await readJson(request)), 201));
