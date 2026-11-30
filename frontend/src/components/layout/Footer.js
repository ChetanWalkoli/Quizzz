'use client';

export default function Footer() {
  return (
    <footer className="border-t border-terminal-border mt-auto">
      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="text-terminal-text-dim text-xs">
            <span className="text-terminal-primary">QUIZZZ</span>
            <span> │ AI-Powered Classroom Quiz & Assessment Platform</span>
          </div>
          <div className="text-terminal-text-dim text-xs">
            <span>Powered by </span>
            <span className="text-terminal-secondary">AI</span>
            <span> │ Built with </span>
            <span className="text-terminal-primary">Next.js</span>
          </div>
          <div className="text-terminal-text-dim text-xs">
            © {new Date().getFullYear()} <span className="text-terminal-primary">QUIZZZ</span>
          </div>
        </div>
        <div className="text-center mt-2">
          <span className="text-terminal-text-dim text-[10px]">
            ═══════════════════════════════════════════════════════════════
          </span>
        </div>
      </div>
    </footer>
  );
}
