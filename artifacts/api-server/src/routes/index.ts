import { Router, type IRouter } from "express";
import healthRouter from "./health";
import leaderboardRouter from "./leaderboard";
import statsRouter from "./stats";
import examsRouter from "./exams";
import resultsRouter from "./results";
import notesRouter from "./notes";
import premiumRouter from "./premium";
import usersRouter from "./users";
import paymentsRouter from "./payments";
import adminRouter from "./admin";
import adminCouponsRouter from "./admin-coupons";
import adminUsersRouter from "./admin-users";
import adminBannersRouter from "./admin-banners";
import adminTicketsRouter from "./admin-tickets";
import achievementsRouter from "./achievements";

const router: IRouter = Router();

router.use(healthRouter);
router.use(leaderboardRouter);
router.use(statsRouter);
router.use(examsRouter);
router.use(resultsRouter);
router.use(notesRouter);
router.use(premiumRouter);
router.use(achievementsRouter);
router.use(usersRouter);
router.use(paymentsRouter);
router.use(adminRouter);
router.use(adminCouponsRouter);
router.use(adminUsersRouter);
router.use(adminBannersRouter);
router.use(adminTicketsRouter);

export default router;
