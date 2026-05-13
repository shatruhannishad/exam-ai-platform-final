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

const router: IRouter = Router();

router.use(healthRouter);
router.use(leaderboardRouter);
router.use(statsRouter);
router.use(examsRouter);
router.use(resultsRouter);
router.use(notesRouter);
router.use(premiumRouter);
router.use(usersRouter);
router.use(paymentsRouter);

export default router;
