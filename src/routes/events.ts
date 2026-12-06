import express, { Router, Request, Response } from "express";

const router = Router();

interface AnalyticsEvent {
  name: string;
  userId?: string;
  ts?: string;
  props?: Record<string, unknown>;
}

const MAX_BATCH_BYTES = "256kb";
const recentEvents: AnalyticsEvent[] = [];
const RECENT_LIMIT = 500;

function logError(message: string, fields: Record<string, unknown> = {}) {
  console.log(JSON.stringify({ severity: "ERROR", message, ...fields }));
}

// Batches are newline-delimited JSON, one event per line.
router.post(
  "/analytics/events",
  express.text({ type: "application/x-ndjson", limit: MAX_BATCH_BYTES }),
  (req: Request, res: Response) => {
    if (typeof req.body !== "string") {
      res.status(415).json({ error: "Send events as application/x-ndjson" });
      return;
    }

    const lines = req.body.split("\n");
    const accepted: AnalyticsEvent[] = [];

    for (let i = 0; i < lines.length; i++) {
      let event: AnalyticsEvent;
      try {
        event = JSON.parse(lines[i]);
      } catch (err) {
        logError("Failed to parse analytics event batch", {
          line: i + 1,
          lines: lines.length,
          reason: (err as Error).message,
        });
        res.status(400).json({ error: `Invalid event on line ${i + 1}` });
        return;
      }
      if (typeof event?.name !== "string") {
        res.status(400).json({ error: `Event on line ${i + 1} is missing 'name'` });
        return;
      }
      accepted.push(event);
    }

    recentEvents.push(...accepted);
    if (recentEvents.length > RECENT_LIMIT) {
      recentEvents.splice(0, recentEvents.length - RECENT_LIMIT);
    }
    res.status(202).json({ accepted: accepted.length });
  }
);

export default router;
