
import React, { useState } from 'react';
import { User } from '../types';
import { APP_NAME } from '../constants';
import { Lock, User as UserIcon, ShieldCheck } from 'lucide-react';

interface Props {
  onLogin: (u: User) => void;
}

const Login: React.FC<Props> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.toUpperCase() === 'ADMIN' && password === 'ADMIN') {
      onLogin({ id: '1', username: 'ADMIN', role: 'ADMIN' });
    } else {
      setError('بيانات الدخول غير صحيحة');
    }
  };

  return (
    <div className="min-h-screen bg-[#052c20] flex items-center justify-center p-6 relative overflow-hidden font-tajawal" dir="rtl">
      {/* Abstract Background Shapes */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-400/10 rounded-full blur-[120px]" />
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-emerald-900/40 rounded-full blur-[100px]" />
      
      <div className="w-full max-w-md bg-white rounded-[3.5rem] p-12 shadow-2xl relative z-10 animate-scaleIn border border-white/20">
        <div className="text-center mb-12">
          <div className="w-20 h-20 bg-emerald-100 text-emerald-700 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg rotate-3">
             <ShieldCheck size={48} />
          </div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tight">{APP_NAME}</h2>
          <p className="text-slate-400 font-bold mt-2">يرجى تسجيل الدخول للمتابعة</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest px-2">اسم المستخدم</label>
            <div className="relative">
              <UserIcon className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
              <input 
                required
                className="w-full pr-14 pl-6 py-5 bg-slate-50 border border-slate-100 rounded-2xl font-bold focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                value={username}
                onChange={e => setUsername(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest px-2">كلمة المرور</label>
            <div className="relative">
              <Lock className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
              <input 
                type="password"
                required
                className="w-full pr-14 pl-6 py-5 bg-slate-50 border border-slate-100 rounded-2xl font-bold focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </div>
          </div>

          {error && <p className="text-center text-rose-500 font-black text-sm animate-pulse">{error}</p>}

          <button 
            type="submit" 
            className="w-full bg-emerald-900 text-white py-6 rounded-2xl font-black text-xl shadow-2xl shadow-emerald-900/40 hover:bg-black transition-all active:scale-95 transform mt-4"
          >
            دخول النظام
          </button>
        </form>

        <div className="mt-12 pt-8 border-t border-slate-50 text-center">
          <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">الدخول الافتراضي: ADMIN / ADMIN</p>
        </div>
      </div>
    </div>
  );
};

export default Login;
