
import React, { useState, useRef, useEffect } from 'react';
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
      const allAccounts = await db.getAccounts();
      const balances = await Promise.all(allAccounts.map(async a => ({ 
        name: a.name, 
        bal: await db.getAccountBalances(a.id) 
      })));
      
      const context = `بيانات الحسابات والأرصدة الحالية في النظام:\n${JSON.stringify(balances)}`;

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

      setMessages(prev => [...prev, { role: 'ai', content: data.text || 'عذراً، لم أتمكن من المعالجة حالياً.' }]);
    } catch (e) {
      console.error(e);
      setMessages(prev => [...prev, { role: 'ai', content: 'خطأ في الاتصال بالمستشار الذكي. يرجى التأكد من تشغيل مفتاح API.' }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-200px)] bg-white dark:bg-slate-900 rounded-[3rem] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden animate-fadeIn transition-colors">
      <div className="bg-emerald-900 dark:bg-emerald-950 p-8 text-white flex justify-between items-center shadow-lg transition-colors">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-emerald-700 dark:bg-emerald-800 rounded-2xl animate-pulse"><BrainCircuit size={32} /></div>
          <div><h2 className="text-2xl font-black">المستشار المالي الذكي</h2><p className="text-emerald-400 dark:text-emerald-500 text-[10px] font-black uppercase tracking-widest">Gemini 3 Pro Powered</p></div>
        </div>
      </div>
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-10 space-y-6 bg-slate-50/50 dark:bg-slate-900/50 transition-colors">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-scaleIn`}>
            <div className={`p-6 rounded-[2rem] shadow-sm max-w-[80%] transition-colors ${m.role === 'user' ? 'bg-emerald-600 dark:bg-emerald-700 text-white rounded-tr-none' : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-100 dark:border-slate-700 rounded-tl-none'}`}>
              <p className="font-bold text-sm whitespace-pre-wrap leading-relaxed">{m.content}</p>
            </div>
          </div>
        ))}
        {isTyping && <div className="p-4 bg-white/50 dark:bg-slate-800/50 rounded-2xl italic text-xs text-slate-400 dark:text-slate-500 animate-pulse transition-colors">جاري التحليل المالي...</div>}
      </div>
      <div className="p-8 bg-white dark:bg-slate-900 border-t border-slate-50 dark:border-slate-800 transition-colors">
        <div className="relative flex items-center">
          <input className="w-full pr-6 pl-16 py-5 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-[2.5rem] font-bold outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 dark:focus:border-emerald-400 transition-all dark:text-white" placeholder="اسأل عن أي تحليل مالي أو ملخص أرصدة..." value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSend()} />
          <button disabled={isTyping} onClick={handleSend} className="absolute left-3 p-4 bg-emerald-900 dark:bg-emerald-800 text-white rounded-full hover:bg-black dark:hover:bg-slate-700 transition-all active:scale-90 disabled:opacity-50"><Send size={24} /></button>
        </div>
      </div>
    </div>
  );
};

export default AICounselor;
