import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import {
  Activity, Brain, Home, LogOut, Menu, Shield, Target, Trophy,
  User as UserIcon, X, Zap,
} from 'lucide-react';
import { useAuthStore } from '@/lib/authStore';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Primitives';
import { cn, getInitials } from '@/lib/utils';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/matches', label: 'Live Matches' },
  { to: '/predictions', label: 'Predictions' },
  { to: '/leaderboard', label: 'Leaderboard' },
  { to: '/ai-lab', label: 'AI Cricket Lab' },
  { to: '/about', label: 'About' },
];

const MOBILE_TABS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/match/demo', label: 'Live', icon: Activity, end: false },
  { to: '/predictions', label: 'Predict', icon: Target, end: false },
  { to: '/leaderboard', label: 'Ranks', icon: Trophy, end: false },
  { to: '/ai-lab', label: 'AI Lab', icon: Brain, end: false },
];

export function Navbar() {
  const { user, logout, isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate('/');
  };

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-xl focus:bg-[#16D9A0] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-[#080D18]"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-50 border-b border-[#9CAFC3]/12 bg-[#080D18]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0" aria-label="KRIKBUZZ LIVE Home">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#16D9A0] to-[#00B8FF] text-[#080D18] shadow-md shadow-[#16D9A0]/20 transition-transform group-hover:scale-105">
              <Zap className="h-5 w-5 fill-current" />
              <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#FF5268] ring-2 ring-[#080D18] animate-live-dot" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-display text-base font-bold tracking-tight text-[#F8FAFC]">
                KRIKBUZZ <span className="text-[#16D9A0]">LIVE</span>
              </span>
              <span className="hidden sm:block text-[10px] tracking-wider uppercase text-[#9CAFC3]">
                Every Ball. Every Insight.
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                    isActive
                      ? 'text-[#16D9A0] bg-[#16D9A0]/10'
                      : 'text-[#9CAFC3] hover:text-[#F8FAFC] hover:bg-[#1B2940]/60'
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* Auth Actions */}
          <div className="hidden lg:flex items-center gap-2.5">
            <Link to="/match/demo">
              <Badge variant="live" className="cursor-pointer hover:bg-[#FF5268]/25 transition-colors py-1 px-3">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF5268] animate-live-dot" />
                DEMO LIVE
              </Badge>
            </Link>
            {isAuthenticated() && user ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/profile"
                  className="flex items-center gap-2 rounded-xl border border-[#9CAFC3]/20 bg-[#141F30] px-2.5 py-1.5 hover:border-[#16D9A0]/50 transition-colors"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#16D9A0]/20 text-[11px] font-bold text-[#16D9A0]">
                    {getInitials(user.name)}
                  </span>
                  <span className="max-w-[110px] truncate text-xs font-medium text-[#F8FAFC]">{user.name}</span>
                  {user.role === 'admin' && <Shield className="h-3.5 w-3.5 text-[#A78BFA]" aria-label="Admin" />}
                </Link>
                <Button variant="ghost" size="icon" onClick={handleLogout} title="Logout" aria-label="Logout">
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login">
                  <Button variant="ghost" size="sm">Login</Button>
                </Link>
                <Link to="/signup">
                  <Button variant="primary" size="sm">Sign Up</Button>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Actions */}
          <div className="flex lg:hidden items-center gap-2">
            <Link to="/match/demo" aria-label="Watch Live Demo Match">
              <Badge variant="live" className="py-1 px-2.5 text-[10px]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF5268] animate-live-dot" />
                LIVE
              </Badge>
            </Link>
            <button
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#9CAFC3]/20 bg-[#141F30] text-[#F8FAFC]"
              onClick={() => setOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={open}
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {open && (
          <nav
            aria-label="Mobile navigation drawer"
            className="lg:hidden border-t border-[#9CAFC3]/12 bg-[#0B1220] px-4 py-4 space-y-1.5 shadow-2xl"
          >
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'block px-3.5 py-2.5 rounded-xl text-sm font-medium',
                    isActive ? 'bg-[#16D9A0]/15 text-[#16D9A0]' : 'text-[#9CAFC3] hover:bg-[#1B2940] hover:text-white'
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
            <div className="pt-3 mt-2 border-t border-[#9CAFC3]/12 flex items-center gap-2">
              {isAuthenticated() && user ? (
                <>
                  <Link to="/profile" onClick={() => setOpen(false)} className="flex-1">
                    <Button variant="secondary" className="w-full"><UserIcon className="h-4 w-4" /> {user.name}</Button>
                  </Link>
                  <Button variant="outline" onClick={handleLogout} aria-label="Logout"><LogOut className="h-4 w-4" /></Button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setOpen(false)} className="flex-1">
                    <Button variant="secondary" className="w-full">Login</Button>
                  </Link>
                  <Link to="/signup" onClick={() => setOpen(false)} className="flex-1">
                    <Button variant="primary" className="w-full">Sign Up</Button>
                  </Link>
                </>
              )}
            </div>
          </nav>
        )}
      </header>
    </>
  );
}

export function MobileBottomNav() {
  return (
    <nav
      aria-label="Quick mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#9CAFC3]/14 bg-[#080D18]/94 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-16">
        {MOBILE_TABS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors',
                isActive ? 'text-[#16D9A0]' : 'text-[#9CAFC3] hover:text-[#F8FAFC]'
              )
            }
          >
            <item.icon className="h-4 w-4" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-[#9CAFC3]/12 bg-[#080D18] py-8 pb-24 md:pb-8 mt-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#9CAFC3]">
        <div className="flex items-center gap-2">
          <span className="font-display font-bold text-[#F8FAFC]">KRIKBUZZ <span className="text-[#16D9A0]">LIVE</span></span>
          <span>•</span>
          <span>Every Ball. Every Fan. Every Insight.</span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/matches" className="hover:text-[#F8FAFC] flex items-center gap-1"><Activity className="h-3.5 w-3.5 text-[#16D9A0]" /> Live</Link>
          <Link to="/leaderboard" className="hover:text-[#F8FAFC] flex items-center gap-1"><Trophy className="h-3.5 w-3.5 text-[#F5B942]" /> Leaderboard</Link>
          <Link to="/ai-lab" className="hover:text-[#F8FAFC] flex items-center gap-1"><Brain className="h-3.5 w-3.5 text-[#A78BFA]" /> AI Lab</Link>
        </div>
      </div>
    </footer>
  );
}
