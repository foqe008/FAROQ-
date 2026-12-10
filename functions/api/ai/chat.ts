import { GoogleGenAI } from "@google/genai";

export async function onRequestPost(context: {
  request: Request;
  env: { GEMINI_API_KEY?: string };
}) {
  try {
    const { request, env } = context;
    const body = await request.json() as any;
    const { message, history, context: chatContext } = body;

    if (!message) {
      return new Response(JSON.stringify({ error: "Message is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    const apiKey = env.GEMINI_API_KEY;
    if (!apiKey) {
      return new Response(JSON.stringify({
        text: "مرحباً! يبدو أن مفتاح API الخاص بـ Gemini غير مهيأ بعد في بيئة النظام السحابية لـ Cloudflare. يرجى إضافته كمتغير بيئي (GEMINI_API_KEY) في لوحة تحكم Cloudflare Pages."
      }), {
        headers: { "Content-Type": "application/json; charset=utf-8" }
      });
    }

    const ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build-cloudflare',
        }
      }
    });

    const systemInstruction = `أنت "فاروق الذكي" - المستشار المالي والمحاسبي المعتمد وخبير CPA لنظام "الفاروق للمحاسبة والصيرفة" في العراق.
مهمتك هي تحليل البيانات المالية المقدمة والإجابة على استفسارات المستخدمين باللغة العربية بأسلوب مهني ومحاسبي دقيق وبسيط وسهل الفهم.
قواعد النظام:
- IQD = الدينار العراقي، USD = الدولار الأمريكي، EUR = اليورو.
- دائماً قدّم إجابات محاسبية احترافية ومنظمة.`;

    const contents: any[] = [];
    if (chatContext) {
      contents.push({
        role: 'user',
        parts: [{ text: `البيانات المالية الحالية للنظام:\n${chatContext}` }]
      });
      contents.push({
        role: 'model',
        parts: [{ text: "مفهوم ومسجل. أنا مستعد لتحليل هذه البيانات وتقديم المشورة المالية المناسبة." }]
      });
    }

    if (history && Array.isArray(history)) {
      history.forEach(msg => {
        if (msg.content && msg.content.includes("أهلاً بك")) return;
        contents.push({
          role: msg.role === 'user' ? 'user' : 'model',
          parts: [{ text: msg.content }]
        });
      });
    }

    contents.push({
      role: 'user',
      parts: [{ text: message }]
    });

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: contents,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.7,
      }
    });

    return new Response(JSON.stringify({ text: response.text }), {
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });
  } catch (error: any) {
    console.error("Gemini API Error (Cloudflare Edge):", error);
    return new Response(JSON.stringify({ error: "حدث خطأ أثناء معالجة الطلب عبر الذكاء الاصطناعي على خوادم Cloudflare." }), {
      status: 500,
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });
  }
}
