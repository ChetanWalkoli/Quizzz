'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import TerminalWindow from '@/components/terminal/TerminalWindow';
import TerminalButton from '@/components/ui/TerminalButton';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState([]);
  const { login } = useAuth();
  const router = useRouter();

  const addLog = (message, type = 'info') => {
    setLogs(prev => [...prev, { message, type, time: new Date().toLocaleTimeString('en-US', { hour12: false }) }]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    addLog('[AUTH] Initiating login sequence...');
    addLog(`[AUTH] Target: ${email}`);

    try {
      await login(email, password);
      addLog('[OK] Authentication successful.', 'success');
      addLog('[OK] Redirecting to dashboard...', 'success');
      setTimeout(() => router.push('/dashboard'), 1000);
    } catch (err) {
      addLog(`[ERR] ${err.message}`, 'error');
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg"
      >
        <TerminalWindow title="AUTH // LOGIN">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* System log */}
            <div className="border border-terminal-border p-3 mb-4 max-h-32 overflow-y-auto">
              <div className="text-terminal-text-dim text-xs mb-1">[SYSTEM LOG]</div>
              {logs.length === 0 && (
                <div className="text-terminal-text-dim text-xs">
                  Awaiting authentication credentials...
                </div>
              )}
              {logs.map((log, i) => (
                <div key={i} className={`text-xs ${
                  log.type === 'success' ? 'text-terminal-primary' :
                  log.type === 'error' ? 'text-terminal-error' :
                  'text-terminal-text-mid'
                }`}>
                  <span className="text-terminal-text-dim">[{log.time}]</span> {log.message}
                </div>
              ))}
            </div>

            {/* Email */}
            <div>
              <label className="text-terminal-text-mid text-xs block mb-1">EMAIL:</label>
              <div className="flex items-center gap-2 border border-terminal-border p-2">
                <span className="text-terminal-muted text-xs">{'>'}</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@quizforge.io"
                  required
                  className="terminal-input text-sm"
                  autoComplete="email"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="text-terminal-text-mid text-xs block mb-1">PASSWORD:</label>
              <div className="flex items-center gap-2 border border-terminal-border p-2">
                <span className="text-terminal-muted text-xs">{'>'}</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="terminal-input text-sm"
                  autoComplete="current-password"
                />
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="text-terminal-error text-xs text-glow-error p-2 border border-terminal-error/30">
                [ERR] {error}
              </div>
            )}

            {/* Submit */}
            <div className="pt-2">
              <TerminalButton
                type="submit"
                variant="primary"
                size="lg"
                disabled={loading}
                className="w-full"
              >
                {loading ? 'AUTHENTICATING...' : 'LOGIN'}
              </TerminalButton>
            </div>

            {/* Register link */}
            <div className="text-center pt-2">
              <span className="text-terminal-text-dim text-xs">
                No account? {' '}
                <Link href="/register" className="text-terminal-secondary hover:text-glow-amber">
                  [REGISTER]
                </Link>
              </span>
            </div>
          </form>
        </TerminalWindow>
      </motion.div>
    </div>
  );
}
