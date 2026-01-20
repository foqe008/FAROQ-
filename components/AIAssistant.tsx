
import React, { useState } from 'react';
import { GoogleGenAI } from '@google/genai';
import { db } from '../services/db';
import { MAIN_BOX_ID } from '../constants';
import { Send, Bot } from 'lucide-react';

const AIAssistant: React.FC = () => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<{ role: 'user' | 'ai'; content: string }[]>([
    { role: 'ai', content: 'أهلاً بك في المساعد الذكي لنظام الفاروق. كيف يمكنني مساعدتك في تحليل حساباتك اليوم؟' }
  ]);
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setLoading(true);

    try {
      const accounts = db.getAccounts();
      const balances = accounts.map(a => ({
        name: a.name,
        balance: db.getAccountBalances(a.id)
      }));

      const context = `
        Current Accounting Data:
        Main Cash Box Balance: ${JSON.stringify(db.getAccountBalances(MAIN_BOX_ID))}
        Customer Accounts and their balances: ${JSON.stringify(balances)}
        
        System Rules:
        IQD = Iraqi Dinar, USD = US Dollar.
        You are a senior financial advisor for the Al-Farooq accounting system.
        Answer in Arabic. Keep it professional and helpful.
      `;

      // Create a fresh instance for the request
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: `${context}\n\nUser Question: ${userMsg}`,
        config: {
          systemInstruction: "You are a professional accountant assistant for 'Al-Farooq Accounting'. Help users understand their balances, detect anomalies, or provide summaries. Always respond in Arabic."
        }
      });

      // Use the .text property directly
      setMessages(prev => [...prev, { role: 'ai', content: response.text || 'عذراً، لم أستطع فهم الطلب.' }]);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { role: 'ai', content: 'حدث خطأ أثناء الاتصال بالخادم الذكي.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[70vh] bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="bg-emerald-900 p-4 text-white flex items-center gap-3">
        <Bot />
        <h2 className="font-bold">المساعد الذكي (AI)</h2>
      </div>
      
      <div className="flex-1 p-6 overflow-y-auto space-y-4 bg-gray-50">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] p-4 rounded-2xl shadow-sm ${m.role === 'user' ? 'bg-emerald-600 text-white rounded-tl-none' : 'bg-white text-gray-800 border border-gray-100 rounded-tr-none'}`}>
              <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white p-4 rounded-2xl border border-gray-100 animate-pulse text-gray-400 italic">
              جاري التفكير...
            </div>
          </div>
        )}
      </div>

      <div className="p-4 bg-white border-t border-gray-100">
        <div className="relative flex items-center">
          <input
            type="text"
            className="w-full pr-4 pl-12 py-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
            placeholder="اسأل المساعد الذكي عن ملخص الحسابات..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyPress={e => e.key === 'Enter' && handleSend()}
          />
          <button 
            disabled={loading}
            onClick={handleSend}
            className="absolute left-3 p-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50"
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default AIAssistant;
