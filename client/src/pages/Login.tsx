import { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { motion, AnimatePresence } from 'framer-motion';
import { Key, User, GraduationCap, Building2, Loader2 } from 'lucide-react';

export default function Login() {
  const { login } = useStore();
  const [tab, setTab] = useState<'STUDENT' | 'STAFF'>('STUDENT');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [slowNotice, setSlowNotice] = useState(false);

  useEffect(() => {
    if (!loading) {
      setSlowNotice(false);
      return;
    }
    const timer = setTimeout(() => setSlowNotice(true), 3500);
    return () => clearTimeout(timer);
  }, [loading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Please enter both username and password.');
      return;
    }

    setError('');
    setLoading(true);
    const result = await login(username, password);
    if (!result.success) {
      setError(result.error || 'Invalid credentials. Please try again.');
    }
    setLoading(false);
  };

  const quickFill = (roleTab: 'STUDENT' | 'STAFF', u: string, p: string) => {
    setTab(roleTab);
    setUsername(u);
    setPassword(p);
    setError('');
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1541339907198-e08756dedf3f?q=80&w=2070&auto=format&fit=crop')] bg-cover bg-center opacity-10 blur-sm pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/20 rounded-full blur-[120px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-card/85 backdrop-blur-xl p-8 rounded-3xl border border-white/10 shadow-2xl relative z-10"
      >
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary/20 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-primary/30 shadow-[0_0_30px_rgba(6,182,212,0.25)]">
            <Building2 size={32} className="text-primary" />
          </div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
            Campus Intelligence
          </h1>
          <p className="text-muted-foreground text-sm mt-2">
            Sign in to the unified infrastructure portal
          </p>
        </div>

        <div className="flex p-1 bg-black/40 rounded-xl mb-6 border border-white/5">
          <button
            type="button"
            onClick={() => {
              setTab('STUDENT');
              setUsername('');
              setPassword('');
              setError('');
            }}
            className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all flex items-center justify-center gap-2 ${
              tab === 'STUDENT'
                ? 'bg-primary text-primary-foreground shadow-lg'
                : 'text-muted-foreground hover:text-white'
            }`}
          >
            <GraduationCap size={16} /> Student
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('STAFF');
              setUsername('');
              setPassword('');
              setError('');
            }}
            className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all flex items-center justify-center gap-2 ${
              tab === 'STAFF'
                ? 'bg-primary text-primary-foreground shadow-lg'
                : 'text-muted-foreground hover:text-white'
            }`}
          >
            <Key size={16} /> Staff / Admin
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <AnimatePresence mode="wait">
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-red-500/20 border border-red-500/50 text-red-300 text-sm p-3 rounded-xl text-center font-medium"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <div>
            <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
              {tab === 'STUDENT' ? 'Register Number' : 'Username or Email'}
            </label>
            <div className="relative">
              <User
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                required
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={tab === 'STUDENT' ? 'e.g. CS24B1012' : 'e.g. admin or staff'}
                className="w-full bg-black/40 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white placeholder:text-white/30 outline-none focus:border-primary transition-colors font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
              Password
            </label>
            <div className="relative">
              <Key
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-black/40 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white placeholder:text-white/30 outline-none focus:border-primary transition-colors font-medium"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-bold py-3 rounded-xl hover:from-emerald-400 hover:to-cyan-400 transition-all shadow-lg shadow-cyan-500/20 mt-6 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                {slowNotice ? 'Waking Server & Signing In...' : 'Authenticating...'}
              </>
            ) : (
              'Sign In'
            )}
          </button>

          {slowNotice && (
            <p className="text-[11px] text-center text-cyan-300/80 animate-pulse">
              Connecting to backend server. Cold starts can take a few seconds...
            </p>
          )}
        </form>

        <div className="mt-8 pt-6 border-t border-white/10 text-center">
          <p className="text-xs text-muted-foreground font-medium mb-2 uppercase tracking-wider">
            Demo Credentials (Click to Fill)
          </p>
          <div className="flex flex-wrap justify-center gap-2 text-[11px] text-white/75 font-mono bg-black/40 p-3 rounded-xl border border-white/5">
            <button
              type="button"
              onClick={() => quickFill('STAFF', 'admin', 'admin123')}
              className="px-2 py-1 rounded bg-white/5 hover:bg-primary/20 hover:text-cyan-300 transition-colors"
            >
              Admin: admin / admin123
            </button>
            <button
              type="button"
              onClick={() => quickFill('STUDENT', 'CS24B1012', 'password123')}
              className="px-2 py-1 rounded bg-white/5 hover:bg-primary/20 hover:text-cyan-300 transition-colors"
            >
              Student: CS24B1012 / password123
            </button>
            <button
              type="button"
              onClick={() => quickFill('STAFF', 'staff', 'staff123')}
              className="px-2 py-1 rounded bg-white/5 hover:bg-primary/20 hover:text-cyan-300 transition-colors"
            >
              Staff: staff / staff123
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
