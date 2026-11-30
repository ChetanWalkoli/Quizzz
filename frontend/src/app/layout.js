import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';

export const metadata = {
  title: 'Quizzz — AI-Powered Classroom Quiz & Assessment Platform',
  description: 'Create, conduct and analyze quizzes with AI-powered assistance.',
  keywords: ['quiz', 'AI', 'classroom', 'assessment', 'learning', 'education'],
  openGraph: {
    title: 'Quizzz — AI-Powered Classroom Quiz & Assessment Platform',
    description: 'Create, conduct and analyze quizzes with AI-powered assistance.',
    type: 'website',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:ital,wght@0,100..800;1,100..800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-mono bg-terminal-bg text-terminal-primary min-h-screen flex flex-col antialiased">
        <AuthProvider>
          {/* Scanline overlay for CRT effect */}
          <div className="scanline-overlay" />
          
          {/* Matrix background */}
          <div className="matrix-bg" />
          
          <Navbar />
          
          <main className="flex-1">
            {children}
          </main>
          
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
