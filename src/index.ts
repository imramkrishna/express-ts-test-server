import fs from "fs";
import path from "path";
import express, { Router } from "express";

const app = express();

// Middleware
app.use(express.json());

// Every module in ./routes exports a Router as its default export.
const routesDir = path.join(__dirname, "routes");
const routeFiles = fs
  .readdirSync(routesDir)
  .filter((file) => /\.(js|ts)$/.test(file) && !file.endsWith(".d.ts"))
  .sort();

for (const file of routeFiles) {
  const router: Router = require(path.join(routesDir, file)).default;
  app.use(router);
}

export default app;
