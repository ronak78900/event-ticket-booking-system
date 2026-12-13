import { useState } from 'react';
import { Calendar, Lock, Mail, ShieldCheck, Sparkles, Ticket, User } from 'lucide-react';

export default function AuthView({ onAuthSuccess, authApi }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminSecret, setAdminSecret] = useState('');
  const [showAdminSecret, setShowAdminSecret] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      let data;
      if (mode === 'login') {
        data = await authApi.login({ email, password });
      } else {
        const payload = { name, email, password };
        if (showAdminSecret && adminSecret.trim()) {
          payload.admin_secret = adminSecret.trim();
        }
        data = await authApi.register(payload);
      }
      onAuthSuccess(data);
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoCredentials = (demoEmail, demoPassword) => {
    setMode('login');
    setError('');
    setEmail(demoEmail);
    setPassword(demoPassword);
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Hero Showcase */}
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-xs font-semibold tracking-wide uppercase">
            <Sparkles className="w-3.5 h-3.5" />
            Live Ticketing Platform
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Reserve unforgettable{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-sky-400 to-emerald-400 bg-clip-text text-transparent">
              live experiences
            </span>
          </h1>
          <p className="text-slate-400 text-base sm:text-lg leading-relaxed">
            Discover upcoming concerts, tech conferences, championship sports, and
            theatre shows. Book seats instantly with real-time availability and
            flexible cancellations.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4">
              <Ticket className="w-5 h-5 text-indigo-400 mb-2" />
              <h3 className="text-sm font-semibold text-white">Instant Seat Lock</h3>
              <p className="text-xs text-slate-400 mt-1">
                Atomic ticket reservation guarantees accurate live seat counts.
              </p>
            </div>
            <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4">
              <Calendar className="w-5 h-5 text-sky-400 mb-2" />
              <h3 className="text-sm font-semibold text-white">Smart Filtering</h3>
              <p className="text-xs text-slate-400 mt-1">
                Search by venue, category, date range, and ticket price.
              </p>
            </div>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-6">
          <div className="rounded-3xl bg-slate-900/90 backdrop-blur-xl border border-slate-800 shadow-2xl shadow-indigo-950/30 p-6 sm:p-8">
            <div className="flex rounded-2xl bg-slate-950 p-1.5 border border-slate-800 mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`flex-1 py-2.5 text-sm font-semibold rounded-xl transition ${
                  mode === 'login'
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`flex-1 py-2.5 text-sm font-semibold rounded-xl transition ${
                  mode === 'register'
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Create Account
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-300"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-sm"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={mode === 'register' ? 6 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-sm"
                  />
                </div>
              </div>

              {mode === 'register' && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAdminSecret((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-indigo-300 transition"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {showAdminSecret ? 'Hide admin invite key' : 'Registering as an administrator?'}
                  </button>
                  {showAdminSecret && (
                    <input
                      type="password"
                      value={adminSecret}
                      onChange={(e) => setAdminSecret(e.target.value)}
                      placeholder="Optional admin registration secret"
                      className="mt-2 w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm"
                    />
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 disabled:opacity-60 text-white font-semibold text-sm shadow-lg shadow-indigo-600/25 transition"
              >
                {loading
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign In to EventHub'
                    : 'Create Account & Continue'}
              </button>
            </form>

            {/* Quick Demo Fill Helpers */}
            <div className="mt-6 pt-5 border-t border-slate-800/80">
              <p className="text-xs font-medium text-slate-400 mb-2.5">
                Quick-fill seeded demo accounts:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => fillDemoCredentials('alex@eventhub.com', 'User@123')}
                  className="px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left transition"
                >
                  <div className="text-xs font-semibold text-slate-200">Demo User</div>
                  <div className="text-[11px] text-slate-400 truncate">alex@eventhub.com</div>
                </button>
                <button
                  type="button"
                  onClick={() => fillDemoCredentials('admin@eventhub.com', 'Admin@123')}
                  className="px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left transition"
                >
                  <div className="text-xs font-semibold text-amber-300">Demo Admin</div>
                  <div className="text-[11px] text-slate-400 truncate">admin@eventhub.com</div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
