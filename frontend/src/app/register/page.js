'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import TerminalWindow from '@/components/terminal/TerminalWindow';
import TerminalButton from '@/components/ui/TerminalButton';

export default function RegisterPage() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState([]);
  const { register } = useAuth();
  const router = useRouter();

  const addLog = (message, type = 'info') => {
    setLogs(prev => [...prev, { message, type, time: new Date().toLocaleTimeString('en-US', { hour12: false }) }]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      addLog('[ERR] Password mismatch detected.', 'error');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      addLog('[ERR] Password too short. Minimum: 6 chars.', 'error');
      return;
    }

    setLoading(true);
    addLog('[SYS] Creating new user profile...');
    addLog(`[SYS] Username: ${username}`);
    addLog(`[SYS] Email: ${email}`);

    try {
      await register(username, email, password);
      addLog('[OK] Account created successfully.', 'success');
      addLog('[OK] XP: 0 | Level: 1 | Streak: 0', 'success');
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
        <TerminalWindow title="AUTH // REGISTER NEW USER">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* System log */}
            <div className="border border-terminal-border p-3 mb-4 max-h-32 overflow-y-auto">
              <div className="text-terminal-text-dim text-xs mb-1">[SYSTEM LOG]</div>
              {logs.length === 0 && (
                <div className="text-terminal-text-dim text-xs">
                  Ready to create new user profile...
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

            {/* Username */}
            <div>
              <label className="text-terminal-text-mid text-xs block mb-1">USERNAME:</label>
              <div className="flex items-center gap-2 border border-terminal-border p-2">
                <span className="text-terminal-muted text-xs">{'>'}</span>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="h4ck3r"
                  required
                  minLength={3}
                  maxLength={30}
                  className="terminal-input text-sm"
                />
              </div>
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
                  minLength={6}
                  className="terminal-input text-sm"
                />
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="text-terminal-text-mid text-xs block mb-1">CONFIRM PASSWORD:</label>
              <div className="flex items-center gap-2 border border-terminal-border p-2">
                <span className="text-terminal-muted text-xs">{'>'}</span>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="terminal-input text-sm"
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
                {loading ? 'CREATING ACCOUNT...' : 'REGISTER'}
              </TerminalButton>
            </div>

            {/* Login link */}
            <div className="text-center pt-2">
              <span className="text-terminal-text-dim text-xs">
                Already have access? {' '}
                <Link href="/login" className="text-terminal-secondary hover:text-glow-amber">
                  [LOGIN]
                </Link>
              </span>
            </div>
          </form>
        </TerminalWindow>
      </motion.div>
    </div>
  );
}
