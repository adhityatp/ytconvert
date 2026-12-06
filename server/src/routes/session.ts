import { Router } from "express";

const router = Router();

// Ensures the browser has a session cookie before the SPA starts making
// parallel API requests (important in Vite dev mode where HTML is served by
// Vite, not by Express).
router.get("/", (_req, res) => {
  res.json({ ok: true });
});

export default router;
