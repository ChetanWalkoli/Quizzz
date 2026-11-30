'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { NAV_ITEMS } from '@/lib/constants';
import { quizAPI } from '@/lib/api';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [time, setTime] = useState('');
  const [backendStatus, setBackendStatus] = useState('OFFLINE');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString('en-US', { hour12: false }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const checkBackend = async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      const res = await quizAPI.checkHealth();
      setBackendStatus(res.status || 'OFFLINE');
    };
    checkBackend();
    window.addEventListener('focus', checkBackend);
    window.addEventListener('online', checkBackend);
    return () => {
      window.removeEventListener('focus', checkBackend);
      window.removeEventListener('online', checkBackend);
    };
  }, []);

  return (
    <nav className="border-b border-terminal-border bg-terminal-bg/95 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-12">
          {/* Logo */}
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2 group">
              <span className="text-terminal-primary text-glow-strong font-bold text-sm">
                QUIZFORGE
              </span>
              <span className="text-terminal-secondary text-xs">AI</span>
            </Link>

            {/* Backend Status Indicator */}
            <div className="hidden sm:flex items-center gap-2 px-2 border-l border-terminal-border">
              <div className={`w-1.5 h-1.5 rounded-full ${backendStatus === 'ONLINE' ? 'bg-terminal-primary animate-pulse shadow-[0_0_5px_#33ff00]' : 'bg-terminal-error'} `} />
              <span className="text-terminal-text-dim text-[10px] font-mono">
                SYS_NODE: {backendStatus}
              </span>
            </div>
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`
                    px-3 py-1 text-xs font-mono transition-all duration-150
                    ${isActive
                      ? 'text-terminal-primary text-glow border border-terminal-primary/30 bg-terminal-primary/5'
                      : 'text-terminal-text-mid hover:text-terminal-primary'
                    }
                  `}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          {/* Right Side */}
          <div className="flex items-center gap-3">
            <span className="text-terminal-text-dim text-xs hidden sm:inline font-mono">
              {time}
            </span>

            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                <div className="hidden sm:flex items-center gap-2">
                  <span className="text-terminal-secondary text-xs">
                    LVL:{user?.level || 1}
                  </span>
                  <span className="text-terminal-primary text-xs">
                    XP:{user?.xp || 0}
                  </span>
                  <span className="text-terminal-cyan text-xs">
                    🔥{user?.streak || 0}
                  </span>
                </div>
                <span className="text-terminal-text-dim text-xs">│</span>
                <span className="text-terminal-primary text-xs">
                  {user?.username}
                </span>
                <button
                  onClick={logout}
                  className="text-terminal-error text-xs hover:text-terminal-error/80 transition-colors"
                >
                  [EXIT]
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="text-terminal-primary text-xs hover:text-glow transition-all"
                >
                  [LOGIN]
                </Link>
                <Link
                  href="/register"
                  className="text-terminal-secondary text-xs hover:text-glow-amber transition-all"
                >
                  [REGISTER]
                </Link>
              </div>
            )}

            {/* Mobile menu toggle */}
            <button
              className="md:hidden text-terminal-primary text-sm"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? '[×]' : '[≡]'}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden border-t border-terminal-border overflow-hidden"
          >
            <div className="px-4 py-2 space-y-1">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`
                    block px-3 py-2 text-xs font-mono
                    ${pathname === item.href
                      ? 'text-terminal-primary text-glow'
                      : 'text-terminal-text-mid hover:text-terminal-primary'
                    }
                  `}
                >
                  {'>'} {item.label}
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
