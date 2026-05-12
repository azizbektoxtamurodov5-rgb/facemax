import { Router, type IRouter } from "express";
import healthRouter from "./health";
import faceRouter from "./face";

const router: IRouter = Router();

router.use(healthRouter);
router.use(faceRouter);

export default router;
