// src/server.ts
import { createApp } from "./app";
import { config } from "./config/env";

const app = createApp();

const startServer = async () => {
  try {
    const server = app.listen(config.server.port, () => {
      console.log("🚀 Server started successfully!");
      console.log(`📍 Environment: ${config.server.env}`);
      console.log(`🌐 Server running on port ${config.server.port}`);
      console.log(`🔗 API URL: http://localhost:${config.server.port}`);
      console.log(`📧 Email from: ${config.email.from}`);
      console.log("🔐 OAuth Providers:");
      console.log(
        `   Google: ${config.oauth.google.clientId ? "✅ Enabled" : "❌ Disabled"}`,
      );
      console.log(
        `   GitHub: ${config.oauth.github.clientId ? "✅ Enabled" : "❌ Disabled"}`,
      );
      console.log("✅ All systems operational");
    });

    // Graceful shutdown
    const shutdown = async (signal: string) => {
      console.log(`\n${signal} received. Starting graceful shutdown...`);

      server.close(() => {
        console.log("✅ HTTP server closed");
        process.exit(0);
      });

      // Force shutdown after 10 seconds
      setTimeout(() => {
        console.error("❌ Forced shutdown after timeout");
        process.exit(1);
      }, 10000);
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
