import { Router, Request, Response } from "express";

const router = Router();

interface Subscriber {
  id: string;
  email: string;
}

const subscribers: Subscriber[] = [
  "asha.k@example.com",
  "Priya.Sharma@Example.com",
  "dev.team@example.io",
  "ops+alerts@example.com",
  "li.wei@mail.example.co.uk",
  "sean.o'brien@example.ie",
  "marta_g@example.es",
  "noah.b@example.com",
  "MARCO@EXAMPLE.IT",
  "fatima.z@example.ae",
  "kenji@example.jp",
  "emma.w@example.com",
  "lucas-r@example.com.br",
  "olga@example.ru",
  "sam.t@example.org",
  "zoe@example.net",
  "arjun.m@example.in",
  "chloe.d@example.fr",
  "ben@example.de",
  "isla.r@example.nz",
].map((email, i) => ({ id: `sub_${1001 + i}`, email }));

const EMAIL_PATTERN = /^[a-z0-9._-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;

const outbox: { to: string; subject: string; queuedAt: string }[] = [];

router.post("/notifications/broadcast", (req: Request, res: Response) => {
  const subject = typeof req.body?.subject === "string" ? req.body.subject.trim() : "";
  if (!subject) {
    res.status(400).json({ error: "Provide a 'subject'" });
    return;
  }

  let queued = 0;
  let failed = 0;
  for (const subscriber of subscribers) {
    if (!EMAIL_PATTERN.test(subscriber.email)) {
      console.error(`notification error: subscriber=${subscriber.id} reason=invalid recipient address`);
      failed++;
      continue;
    }
    outbox.push({ to: subscriber.email, subject, queuedAt: new Date().toISOString() });
    queued++;
  }

  console.log(`Broadcast "${subject}" queued for ${queued} of ${subscribers.length} subscribers`);
  res.json({ queued, failed, total: subscribers.length });
});

export default router;
