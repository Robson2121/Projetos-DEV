import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

// Load environment variables
dotenv.config();

let aiInstance: GoogleGenAI | null = null;

/**
 * Lazy initializer for the Google GenAI client.
 * Fails gracefully with a clear error if the API key is missing.
 */
function getGeminiClient(): GoogleGenAI {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not defined in the environment. Please add your key in the Settings > Secrets panel.");
    }
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for parsing JSON requests
  app.use(express.json());

  // API endpoint: Check health and API key presence
  app.get("/api/health", (req, res) => {
    const hasKey = !!process.env.GEMINI_API_KEY;
    res.json({
      status: "ok",
      hasApiKey: hasKey,
      message: hasKey 
        ? "Gemini API key is configured. Ready to chat!" 
        : "Gemini API key is missing. Please add it under Settings > Secrets."
    });
  });

  // API endpoint: Chat generation with optional streaming (SSE)
  app.post("/api/chat", async (req, res) => {
    const { contents, systemInstruction, temperature, searchGrounding } = req.body;

    if (!contents || !Array.isArray(contents)) {
      return res.status(400).json({ error: "Missing or invalid 'contents' in request body." });
    }

    try {
      const client = getGeminiClient();

      // Format messages into Gemini format
      const formattedContents = contents.map((msg: any) => ({
        role: msg.role === "user" ? "user" : "model",
        parts: [{ text: msg.content || "" }]
      }));

      // Base model config
      const config: any = {
        temperature: typeof temperature === "number" ? temperature : 1.0,
      };

      if (systemInstruction) {
        config.systemInstruction = systemInstruction;
      }

      if (searchGrounding) {
        config.tools = [{ googleSearch: {} }];
      }

      // Start stream
      const responseStream = await client.models.generateContentStream({
        model: "gemini-2.5-flash",
        contents: formattedContents,
        config
      });

      // Set headers for Server-Sent Events (SSE)
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      let fullResponseText = "";
      let groundingMetadata: any = null;

      for await (const chunk of responseStream) {
        const text = chunk.text || "";
        fullResponseText += text;

        const metadata = chunk.candidates?.[0]?.groundingMetadata;
        if (metadata) {
          groundingMetadata = metadata;
        }

        res.write(`data: ${JSON.stringify({ text, done: false })}\n\n`);
      }

      // Send final packet
      res.write(`data: ${JSON.stringify({ done: true, text: fullResponseText, groundingMetadata })}\n\n`);
      res.end();

    } catch (error: any) {
      console.error("Gemini API Error in /api/chat:", error);
      
      const errorMessage = error.message || "An unexpected error occurred.";
      
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: errorMessage })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ error: errorMessage });
      }
    }
  });

  // Serve Vite or static files based on environment
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
