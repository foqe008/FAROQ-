import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  // Middleware for parsing JSON
  app.use(express.json());

  // API Route: AI Advisor
  app.post("/api/ai/chat", async (req, res) => {
    try {
      const { message, history, context } = req.body;
      
      if (!message) {
        return res.status(400).json({ error: "Message is required" });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.json({ 
          text: "مرحباً! يبدو أن مفتاح API الخاص بـ Gemini غير مهيأ بعد في بيئة النظام السحابية. يرجى تفعيل مفتاح GEMINI_API_KEY في الإعدادات للبدء."
        });
      }

      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const systemInstruction = `أنت "فاروق الذكي" - المستشار المالي والمحاسبي المعتمد وخبير CPA لنظام "الفاروق للمحاسبة والصيرفة" في العراق.
مهمتك هي تحليل البيانات المالية المقدمة والإجابة على استفسارات المستخدمين باللغة العربية بأسلوب مهني ومحاسبي دقيق وبسيط وسهل الفهم.
قواعد النظام:
- IQD = الدينار العراقي، USD = الدولار الأمريكي، EUR = اليورو.
- دائماً قدّم إجابات محاسبية احترافية ومنظمة.`;

      // Map history to Google GenAI format:
      // Format is `{ role: 'user' | 'model', parts: [{ text: '...' }] }`
      const contents = [];
      if (context) {
        contents.push({
          role: 'user',
          parts: [{ text: `البيانات المالية الحالية للنظام:\n${context}` }]
        });
        contents.push({
          role: 'model',
          parts: [{ text: "مفهوم ومسجل. أنا مستعد لتحليل هذه البيانات وتقديم المشورة المالية المناسبة." }]
        });
      }

      if (history && Array.isArray(history)) {
        history.forEach(msg => {
          // Avoid appending the first introductory model message
          if (msg.content && msg.content.includes("أهلاً بك")) return;
          contents.push({
            role: msg.role === 'user' ? 'user' : 'model',
            parts: [{ text: msg.content }]
          });
        });
      }

      // Append current message
      contents.push({
        role: 'user',
        parts: [{ text: message }]
      });

      // Use gemini-3.5-flash as default high performance, safe, cost-efficient model.
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: contents,
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.7,
        }
      });

      res.json({ text: response.text });
    } catch (error: any) {
      console.error("Gemini API Error:", error);
      res.status(500).json({ error: "حدث خطأ أثناء معالجة الطلب عبر الذكاء الاصطناعي." });
    }
  });

  // API Route: Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.use((req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
