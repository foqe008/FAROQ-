
import React, { useState } from 'react';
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
      const allAccounts = await db.getAccounts();
      const balances = await Promise.all(allAccounts.map(async a => ({
        name: a.name,
        balance: await db.getAccountBalances(a.id)
      })));

      const mainBoxBalance = await db.getAccountBalances(MAIN_BOX_ID);

      const context = `رصيد الصندوق الرئيسي: ${JSON.stringify(mainBoxBalance)}\nأرصدة حسابات العملاء: ${JSON.stringify(balances)}`;

      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMsg,
          history: messages,
          context: context
        })
      });

      if (!response.ok) {
        throw new Error("HTTP error " + response.status);
      }

      const data = await response.json();
      if (data.error) {
        throw new Error(data.error);
      }

      setMessages(prev => [...prev, { role: 'ai', content: data.text || 'عذراً، لم أستطع فهم الطلب.' }]);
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
