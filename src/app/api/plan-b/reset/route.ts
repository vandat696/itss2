import { unlink } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { revalidatePath } from "next/cache";
import { db } from "@/backend/database/PrismaClient";
import { cvDirectory } from "@/backend/profile/CvStorage";
import { PLAN_B_PROFILE_ID, PLAN_VARIANT } from "@/shared/planb/PlanBTypes";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const snapshots = await db.cvSnapshot.findMany({
      where: { profileId: PLAN_B_PROFILE_ID },
      select: { fileKey: true },
    });

    await db.$transaction(async (tx) => {
      await tx.growthRecord.deleteMany({ where: { planVariant: PLAN_VARIANT } });
      await tx.milestone.deleteMany({ where: { planVariant: PLAN_VARIANT } });
      await tx.matchAssessment.deleteMany({ where: { planVariant: PLAN_VARIANT } });
      await tx.savedJob.deleteMany({});
      await tx.jobPosting.deleteMany({ where: { planVariant: PLAN_VARIANT, sample: false } });
      await tx.progressRecord.deleteMany({
        where: { OR: [{ profileId: PLAN_B_PROFILE_ID }, { profileId: null }] },
      });
      await tx.baselineProfile.deleteMany({ where: { profileId: PLAN_B_PROFILE_ID } });
      await tx.cvSnapshot.deleteMany({ where: { profileId: PLAN_B_PROFILE_ID } });
      await tx.studentProfile.deleteMany({ where: { id: PLAN_B_PROFILE_ID } });
    });

    const dir = cvDirectory();
    for (const snapshot of snapshots) {
      const target = resolve(dir, snapshot.fileKey);
      if (target.startsWith(dir + sep)) {
        await unlink(target).catch(() => {});
      }
    }

    revalidatePath("/journey");
    revalidatePath("/profile");
    revalidatePath("/jobs");

    return Response.json({
      ok: true,
      planVariant: PLAN_VARIANT,
      profileId: PLAN_B_PROFILE_ID,
      sampleJobsPreserved: true,
    });
  } catch {
    return Response.json(
      { error: "Chưa thể đặt lại dữ liệu Phương án B lúc này. Vui lòng thử lại." },
      { status: 500 },
    );
  }
}
