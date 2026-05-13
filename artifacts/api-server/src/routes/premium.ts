import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, premiumPlansTable } from "@workspace/db";
import { GetPremiumPlansResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/premium/plans", async (_req, res): Promise<void> => {
  const plans = await db
    .select()
    .from(premiumPlansTable)
    .where(eq(premiumPlansTable.isActive, true))
    .orderBy(premiumPlansTable.price);

  res.json(GetPremiumPlansResponse.parse(
    plans.map((p) => ({ ...p, features: p.features as string[] }))
  ));
});

export default router;
