import { db } from "@/backend/database/PrismaClient";
import { handleApi, json, readJson } from "@/backend/http/JsonApi";
import { saveLearningResult } from "@/backend/milestones/MilestoneService";

type Context = { params: Promise<{ id: string }> };
export const GET = (_: Request, { params }: Context) => handleApi(async () => {
  const { id } = await params;
  return json(await db.progressRecord.findUniqueOrThrow({ where: { milestoneId: id } }));
});
export const PUT = (request: Request, { params }: Context) => handleApi(async () => json(await saveLearningResult((await params).id, await readJson(request))));
