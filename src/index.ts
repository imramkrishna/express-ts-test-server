import express, { Request, Response } from "express";

const app = express();

// Middleware
app.use(express.json());

// Hello World route
app.get("/", (req: Request, res: Response) => {
  console.log("Request Received at / route");
  res.json({ message: "Hello World!" });
});
app.get("/test", (req: Request, res: Response) => {
  try {
    throw new Error("Error in /test route get request.");
  } catch (error) {
    console.error("Error : ", error);
  }
  res.send("error")
});
// Health check route
app.get("/health", (req: Request, res: Response) => {
  console.log("Request Received at /health route");
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

export default app;
