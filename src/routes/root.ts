import fs from "fs";
import path from "path";
import { Router, Request, Response } from "express";

const router = Router();

// Hello World route
router.get("/", (req: Request, res: Response) => {
  console.log("Request Received at / route");
  res.json({ message: "Hello World!" });
});
router.get("/test", (req: Request, res: Response) => {
  try {
    throw new Error("Error in /test route get request.");
  } catch (error) {
    console.error("Error : ", error);
  }
  res.send("error")
});
// Health check route
router.get("/health", (req: Request, res: Response) => {
  console.log("Request Received at /health route");
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});
// Deployed package and dependency versions
router.get("/version", (req: Request, res: Response) => {
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, "../package.json"), "utf8"));
  res.json({ name: pkg.name, version: pkg.version, node: process.version, dependencies: pkg.dependencies });
});

export default router;
