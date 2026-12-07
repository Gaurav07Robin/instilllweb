import React, { useState, useEffect, useRef } from 'react';
import { Clock, Menu, X, ArrowUpRight, UserPlus, LogIn, LogOut, UserCheck, ChevronDown, User } from 'lucide-react';
import { LivingTheme } from './LivingCanvas';
import { soundEngine } from '../utils/audio';
import { FirebaseUser, logoutUser } from '../lib/firebase';

interface NavbarProps {
  currentTheme: LivingTheme;
  onThemeCycle: () => void;
  onOpenClockModal: () => void;
  onOpenSoundModal: () => void;
  currentUser: FirebaseUser | null;
  onOpenAuthModal: () => void;
  onOpenProfile: () => void;
  onNavigateHome: (targetHash?: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTheme,
  onThemeCycle,
  onOpenClockModal,
  onOpenSoundModal,
  currentUser,
  onOpenAuthModal,
  onOpenProfile,
  onNavigateHome,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 30);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!currentUser) {
      setProfileMenuOpen(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileMenuOpen]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logoutUser();
      soundEngine.playStepClick();
      setProfileMenuOpen(false);
    } finally {
      setIsLoggingOut(false);
    }
  };

  const navLinks = [
    { name: 'Today', href: '#today' },
    { name: 'Breathe & Sleep', href: '#practice' },
    { name: 'Journal', href: '#journal' },
    { name: 'Telehealth', href: '#telehealth' },
    { name: 'Companions', href: '#companions' },
    { name: 'Desk Clock', href: '#desk-clock' },
    { name: 'Soundboard', href: '#soundboard' },
    { name: 'Guides', href: '#learn' },
  ];

  const userLabel = currentUser
    ? (currentUser.displayName?.split(' ')[0] || currentUser.email?.split('@')[0] || 'Account')
    : 'Login';

  return (
    <header className="fixed top-0 left-0 right-0 z-50 px-2.5 sm:px-4 xl:px-6 pt-3 sm:pt-4 transition-all duration-300">
      <nav
        className={`w-full max-w-7xl mx-auto rounded-full transition-all duration-300 px-3 sm:px-4 xl:px-6 py-2 flex items-center justify-between gap-1.5 xl:gap-4 ${
          scrolled
            ? 'bg-white/95 text-slate-900 border-2 border-slate-900/10 shadow-lg backdrop-blur-xl'
            : 'bg-white/85 text-slate-900 border border-slate-200/90 shadow-sm backdrop-blur-md'
        }`}
      >
        {/* Brand Mascot Logo */}
        <a
          href="#"
          data-cursor="pointer"
          aria-label="instilll Home"
          title="instilll Home"
          className="flex items-center group flex-shrink-0"
          onClick={() => {
            soundEngine.playCatPurr();
            onNavigateHome();
          }}
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full overflow-hidden border-2 border-slate-900/15 shadow-cartoon-sm transition-transform group-hover:scale-110 flex-shrink-0 bg-purple-100">
            <img
              src="./assets/logo.png"
              alt="instilll Brand Logo"
              width="44"
              height="44"
              className="w-full h-full object-cover block select-none"
            />
          </div>
        </a>

        {/* Nav Links (Desktop) */}
        <div className="hidden lg:flex items-center justify-center gap-1.5 xl:gap-3 2xl:gap-5 text-[11px] xl:text-[13px] 2xl:text-sm font-semibold tracking-normal 2xl:tracking-wide uppercase text-slate-600 whitespace-nowrap">
          {navLinks.map((link) => (
            <a
              key={link.name}
              href={link.href}
              data-cursor="pointer"
              onClick={() => {
                soundEngine.playScrubTick();
                onNavigateHome(link.href);
              }}
              className="hover:text-pop-forest transition-colors relative py-1 whitespace-nowrap shrink-0 after:absolute after:bottom-0 after:left-0 after:w-0 after:h-[2px] after:bg-pop-forest after:transition-all hover:after:w-full"
            >
              {link.name}
            </a>
          ))}
        </div>

        {/* Right Status Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          {/* Onboard Therapist Button */}
          <button
            onClick={() => {
              soundEngine.playBreatheBell();
              onNavigateHome('#telehealth');
              window.location.hash = 'telehealth';
              window.dispatchEvent(new CustomEvent('open-therapist-onboarding'));
            }}
            data-cursor="pointer"
            aria-label="Onboard as a Licensed Therapist"
            title="Onboard as a Licensed Therapist"
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 xl:px-4 py-1.5 rounded-full text-[11px] xl:text-xs font-mono font-bold bg-pop-lime text-pop-forest border-2 border-pop-forest shadow-cartoon-sm hover:scale-105 transition-all whitespace-nowrap flex-shrink-0"
          >
            <UserPlus className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="whitespace-nowrap">Onboard Therapist</span>
          </button>

          {/* Interactive Theme Pill (hidden on xs screens to avoid overcrowding) */}
          <button
            onClick={() => {
              onThemeCycle();
              soundEngine.playStepClick();
            }}
            data-cursor="pointer"
            aria-label={`Cycle Living Canvas Theme. Current theme is ${currentTheme}`}
            title="Cycle Living Canvas Theme"
            className="hidden sm:inline-flex px-2 xl:px-3 py-1.5 rounded-full text-[11px] xl:text-xs font-mono font-semibold bg-pop-lime text-pop-forest border border-pop-forest/20 items-center gap-1.5 transition-transform hover:scale-105 shadow-sm whitespace-nowrap flex-shrink-0"
          >
            <span className="w-2 h-2 rounded-full bg-pop-forest animate-pulse" />
            <span>• {currentTheme}</span>
          </button>

          {/* Login / Profile Dropdown Button */}
          <div className="relative flex-shrink-0" ref={profileMenuRef}>
            <button
              onClick={() => {
                soundEngine.playStepClick();
                if (currentUser) {
                  setProfileMenuOpen((prev) => !prev);
                } else {
                  onOpenAuthModal();
                }
              }}
              data-cursor="pointer"
              aria-label={currentUser ? 'Account Menu' : 'Login to instilll'}
              aria-expanded={currentUser ? profileMenuOpen : undefined}
              aria-haspopup={currentUser ? 'menu' : undefined}
              title={currentUser ? `Signed in as ${currentUser.email || userLabel}` : 'Login or Create Account'}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 xl:px-3.5 py-1.5 rounded-full text-[11px] xl:text-xs font-mono font-bold bg-slate-950 text-white border-2 border-slate-950 shadow-cartoon-sm hover:bg-slate-800 hover:scale-105 transition-all whitespace-nowrap flex-shrink-0"
            >
              {currentUser ? (
                <UserCheck className="w-3.5 h-3.5 flex-shrink-0 text-pop-lime" />
              ) : (
                <LogIn className="w-3.5 h-3.5 flex-shrink-0 text-pop-lime" />
              )}
              <span className="whitespace-nowrap max-w-[84px] truncate">{userLabel}</span>
              {currentUser && (
                <ChevronDown
                  className={`w-3.5 h-3.5 flex-shrink-0 text-slate-300 transition-transform duration-150 ${
                    profileMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              )}
            </button>

            {/* Profile Logout Dropdown */}
            {currentUser && profileMenuOpen && (
              <div
                role="menu"
                aria-label="Account menu"
                className="absolute right-0 mt-2.5 w-60 rounded-2xl bg-white/95 backdrop-blur-xl border-2 border-slate-900/15 shadow-cartoon p-2.5 z-50 text-slate-900"
              >
                <div className="flex items-center gap-2.5 px-2 py-1.5">
                  {currentUser.photoURL ? (
                    <img
                      src={currentUser.photoURL}
                      alt={currentUser.displayName || 'User avatar'}
                      className="w-8 h-8 rounded-full border border-pop-forest object-cover flex-shrink-0"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-pop-forest text-white flex items-center justify-center font-bold text-xs flex-shrink-0">
                      {(currentUser.displayName || currentUser.email || 'U').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {currentUser.displayName || 'instilll Member'}
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono truncate">
                      {currentUser.email}
                    </p>
                  </div>
                </div>

                <div className="h-px bg-slate-200/80 my-2" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    soundEngine.playStepClick();
                    setProfileMenuOpen(false);
                    onOpenProfile();
                  }}
                  className="w-full px-3 py-2 rounded-xl text-left text-xs font-mono font-bold text-slate-800 hover:bg-pop-lime/40 hover:text-pop-forest transition-colors flex items-center gap-2 mb-1"
                >
                  <User className="w-3.5 h-3.5 flex-shrink-0 text-pop-forest" />
                  <span>Profile & Verification</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="w-full px-3 py-2 rounded-xl text-left text-xs font-mono font-bold text-rose-600 hover:bg-rose-50 transition-colors flex items-center gap-2 disabled:opacity-50"
                >
                  <LogOut className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{isLoggingOut ? 'Logging out...' : 'Log out'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Mobile Menu Hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-full bg-slate-100 text-slate-700 lg:hidden w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center flex-shrink-0"
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </nav>

      {/* Mobile Nav Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden mt-2 max-w-7xl mx-auto rounded-3xl p-5 bg-white/95 backdrop-blur-2xl text-slate-900 border-2 border-slate-900/10 shadow-2xl animate-in fade-in slide-in-from-top-4 max-h-[85dvh] overflow-y-auto">
          {/* Quick Controls in Mobile Drawer */}
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              soundEngine.playBreatheBell();
              onNavigateHome('#telehealth');
              window.location.hash = 'telehealth';
              window.dispatchEvent(new CustomEvent('open-therapist-onboarding'));
            }}
            className="w-full py-3 px-4 rounded-2xl bg-pop-lime text-pop-forest border-2 border-pop-forest text-xs font-mono font-bold flex items-center justify-center gap-2 shadow-cartoon-sm mb-3"
          >
            <UserPlus className="w-4 h-4" />
            <span>Onboard as Counselling Psychologist</span>
          </button>

          {currentUser && (
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                soundEngine.playStepClick();
                onOpenProfile();
              }}
              className="w-full py-2.5 px-4 rounded-2xl bg-slate-950 text-white text-xs font-mono font-bold flex items-center justify-center gap-2 shadow-sm mb-3"
            >
              <User className="w-4 h-4 text-pop-lime" />
              <span>Profile & Verification</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2 mb-4 pb-4 border-b border-slate-100">
            <button
              onClick={() => {
                onThemeCycle();
                soundEngine.playStepClick();
              }}
              className="py-2.5 px-3 rounded-2xl bg-pop-lime text-pop-forest border border-pop-forest/20 text-xs font-mono font-bold flex items-center justify-center gap-1.5 shadow-sm"
            >
              <span className="w-2 h-2 rounded-full bg-pop-forest animate-pulse" />
              <span>Theme: {currentTheme}</span>
            </button>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenClockModal();
                soundEngine.playBreatheBell();
              }}
              className="py-2.5 px-3 rounded-2xl bg-slate-100 text-slate-800 text-xs font-mono font-bold flex items-center justify-center gap-1.5"
            >
              <Clock className="w-3.5 h-3.5 text-pop-forest" />
              <span>StandBy Clock</span>
            </button>
          </div>

          <div className="flex flex-col gap-1 text-sm font-semibold tracking-wider uppercase">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={() => {
                  soundEngine.playScrubTick();
                  setMobileMenuOpen(false);
                  onNavigateHome(link.href);
                }}
                className="py-3 px-3 rounded-xl text-slate-700 hover:text-pop-forest hover:bg-slate-50 transition-colors flex items-center justify-between"
              >
                <span>{link.name}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
              </a>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};
