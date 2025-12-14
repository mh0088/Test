// api/index.ts
import { createApp } from "../app";
import { VercelRequest, VercelResponse } from "@vercel/node";

const app = createApp();

// Export for Vercel serverless
export default async (req: VercelRequest, res: VercelResponse) => {
  return new Promise((resolve, reject) => {
    app(req as any, res as any, (err?: any) => {
      if (err) {
        return reject(err);
      }
      resolve(undefined);
    });
  });
};
