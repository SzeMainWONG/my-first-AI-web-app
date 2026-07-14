import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // For parsing application/json
  app.use(express.json());

  // API endpoint for suggestion
  app.post("/api/suggest-criterion", async (req, res) => {
    try {
      const { decision, optionA, optionB, criteria } = req.body;

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({
          error: "Gemini API key is not configured. Please add GEMINI_API_KEY to Settings > Secrets."
        });
      }

      // Lazy-initialize Gemini SDK
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const existingNames = Array.isArray(criteria)
        ? criteria.map((c: any) => c.name).join(", ")
        : "None";

      const prompt = `The user is trying to make a decision using a weighted decision matrix.
Decision to make: "${decision || "Not specified"}"
Option A: "${optionA || "Option A"}"
Option B: "${optionB || "Option B"}"
Current list of criteria already considered: [${existingNames}]

Please suggest ONE highly relevant, new criterion they might have missed or should consider adding to make a balanced decision.
Follow these rules:
1. Return ONLY the name of the suggested criterion (e.g., "Work-life balance" or "Growth potential" or "Commute time").
2. Do NOT write any introduction, description, bullet points, numbers, symbols, quotes, or explanations.
3. Keep it brief, ideally between 1 to 4 words.
4. It must not duplicate or be too similar to any existing criteria in: [${existingNames}].`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
      });

      let text = response.text || "";
      
      // Clean up response: remove any quotes, bullet points, or leading/trailing whitespace
      text = text.trim()
        .replace(/^["'-\s•*]+/, "") // leading symbols, bullets, quotes
        .replace(/["'-\s•*]+$/, "") // trailing symbols, bullets, quotes
        .trim();

      if (!text) {
        throw new Error("Empty response received from Gemini.");
      }

      return res.json({ suggestion: text });
    } catch (error: any) {
      console.error("Error generating criterion suggestion:", error);
      return res.status(500).json({
        error: error.message || "Failed to generate suggestion. Please try again."
      });
    }
  });

  // Vite middleware for development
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

startServer();
