import { Router, type IRouter } from "express";
import healthRouter from "./health";
import leaderboardRouter from "./leaderboard";
import statsRouter from "./stats";
import examsRouter from "./exams";
import resultsRouter from "./results";
import notesRouter from "./notes";
import premiumRouter from "./premium";

const router: IRouter = Router();

router.use(healthRouter);
router.use(leaderboardRouter);
router.use(statsRouter);
router.use(examsRouter);
router.use(resultsRouter);
router.use(notesRouter);
router.use(premiumRouter);

export default router;
