
import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI } from '@google/genai';
import { db } from '../services/db';
import { Send, Bot, BrainCircuit } from 'lucide-react';

const AICounselor: React.FC = () => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<{ role: 'user' | 'ai'; content: string }[]>([
    { role: 'ai', content: 'أهلاً بك، أنا "فاروق الذكي". يمكنني تحليل أرصدة الصناديق وحسابات العملاء وتقديم نصائح مالية. اسألني عن أي شيء.' }
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight);
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;
    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsTyping(true);

    try {
      const accounts = db.getAccounts();
      const balances = accounts.map(a => ({ name: a.name, bal: db.getAccountBalances(a.id) }));
      const context = `
        System: Professional Financial Advisor for 'Al-Farooq Accounting'.
        Data Snapshot: ${JSON.stringify(balances)}
        Instruction: Analyze based on the user question in Arabic. Be expert, precise, and professional.
      `;

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: `${context}\n\nUser Question: ${userMsg}`,
        config: { systemInstruction: "You are an expert CPA assistant in Iraq. Help the user with accounting queries in Arabic based on the provided data." }
      });

      setMessages(prev => [...prev, { role: 'ai', content: response.text || 'عذراً، لم أتمكن من المعالجة حالياً.' }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: 'ai', content: 'خطأ في الاتصال بالمستشار الذكي.' }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-200px)] bg-white rounded-[3rem] border border-slate-100 shadow-sm overflow-hidden animate-fadeIn">
      <div className="bg-emerald-900 p-8 text-white flex justify-between items-center shadow-lg">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-emerald-700 rounded-2xl animate-pulse"><BrainCircuit size={32} /></div>
          <div><h2 className="text-2xl font-black">المستشار المالي الذكي</h2><p className="text-emerald-400 text-[10px] font-black uppercase tracking-widest">Gemini 3 Pro Powered</p></div>
        </div>
      </div>
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-10 space-y-6 bg-slate-50/50">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-scaleIn`}>
            <div className={`p-6 rounded-[2rem] shadow-sm max-w-[80%] ${m.role === 'user' ? 'bg-emerald-600 text-white rounded-tr-none' : 'bg-white text-slate-800 border border-slate-100 rounded-tl-none'}`}>
              <p className="font-bold text-sm whitespace-pre-wrap leading-relaxed">{m.content}</p>
            </div>
          </div>
        ))}
        {isTyping && <div className="p-4 bg-white/50 rounded-2xl italic text-xs text-slate-400 animate-pulse">جاري التحليل المالي...</div>}
      </div>
      <div className="p-8 bg-white border-t border-slate-50">
        <div className="relative flex items-center">
          <input className="w-full pr-6 pl-16 py-5 bg-slate-50 border-2 border-slate-100 rounded-[2.5rem] font-bold outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all" placeholder="اسأل عن أي تحليل مالي أو ملخص أرصدة..." value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSend()} />
          <button disabled={isTyping} onClick={handleSend} className="absolute left-3 p-4 bg-emerald-900 text-white rounded-full hover:bg-black transition-all active:scale-90 disabled:opacity-50"><Send size={24} /></button>
        </div>
      </div>
    </div>
  );
};

export default AICounselor;
