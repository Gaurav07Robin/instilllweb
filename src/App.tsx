import React, { useState, useEffect, useRef } from 'react';
import { CustomCursor } from './components/CustomCursor';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { TodayDashboardSection } from './components/TodayDashboardSection';
import { PracticeSection } from './components/PracticeSection';
import { JournalSection } from './components/JournalSection';
import { TherapySection } from './components/TherapySection';
import { PlayCompanionsSection } from './components/PlayCompanionsSection';
import { DeskClockSection } from './components/DeskClockSection';
import { DoomBreakerSection } from './components/DoomBreakerSection';
import { SoundboardSection } from './components/SoundboardSection';
import { ProfileLifelineSection } from './components/ProfileLifelineSection';
import { WellnessLibrarySection } from './components/WellnessLibrarySection';
import { LivingThemesMatrix } from './components/LivingThemesMatrix';
import { Footer } from './components/Footer';
import { StandByClockModal } from './components/StandByClockModal';
import { SoundscapesModal } from './components/SoundscapesModal';
import { AuthModal } from './components/AuthModal';
import { ProfileVerificationPage } from './components/ProfileVerificationPage';
import { LivingTheme } from './components/LivingCanvas';
import { FirebaseUser, subscribeToAuthState } from './lib/firebase';

export const App: React.FC = () => {
  const [currentTheme, setCurrentTheme] = useState<LivingTheme>('CW');
  const [isClockModalOpen, setIsClockModalOpen] = useState(false);
  const [isSoundModalOpen, setIsSoundModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [activePage, setActivePage] = useState<'home' | 'profile'>(() =>
    typeof window !== 'undefined' && window.location.hash === '#profile' ? 'profile' : 'home'
  );

  const wasSignedInRef = useRef(false);

  useEffect(() => {
    const unsubscribe = subscribeToAuthState((user) => {
      const hadUser = wasSignedInRef.current;
      wasSignedInRef.current = Boolean(user);
      setCurrentUser(user);
      if (hadUser && !user) {
        setActivePage('home');
        if (window.location.hash === '#profile') {
          window.history.replaceState(null, '', '#');
        }
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash === '#profile') {
        setActivePage('profile');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setActivePage('home');
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateHome = (targetHash?: string) => {
    setActivePage('home');
    if (targetHash && targetHash.startsWith('#')) {
      setTimeout(() => {
        const el = document.querySelector(targetHash);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 50);
    }
  };

  const themeCycleOrder: LivingTheme[] = ['CW', 'FW', 'MS', 'CD', 'OA', 'TP', 'ZR', 'HW', 'TD', 'LT', 'RT'];

  const cycleTheme = () => {
    const currentIndex = themeCycleOrder.indexOf(currentTheme);
    const nextIndex = (currentIndex + 1) % themeCycleOrder.length;
    setCurrentTheme(themeCycleOrder[nextIndex]);
  };

  return (
    <div className="relative min-h-screen bg-pop-cream text-slate-900 font-sans selection:bg-pop-lime selection:text-pop-forest">
      {/* Skip to Main Content Link for Accessibility & Agentic Crawlers */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[9999] focus:px-5 focus:py-2.5 focus:bg-slate-950 focus:text-white focus:rounded-full focus:font-bold focus:shadow-cartoon focus:outline-none"
      >
        Skip to main content
      </a>

      {/* Bespoke Translucent Hourglass Cursor (Desktop) */}
      <CustomCursor />

      {/* Floating Status & Navigation Header */}
      <Navbar
        currentTheme={currentTheme}
        onThemeCycle={cycleTheme}
        onOpenClockModal={() => setIsClockModalOpen(true)}
        onOpenSoundModal={() => setIsSoundModalOpen(true)}
        currentUser={currentUser}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onOpenProfile={() => {
          setActivePage('profile');
          window.location.hash = 'profile';
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateHome={navigateHome}
      />

      {activePage === 'profile' ? (
        <main id="main-content">
          <ProfileVerificationPage
            user={currentUser}
            onBackToHome={() => {
              setActivePage('home');
              window.history.replaceState(null, '', '#');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </main>
      ) : (
        <>
          <main id="main-content">
        {/* Section 1: Hero with Tilted Cartoon Stickers */}
        <HeroSection
          currentTheme={currentTheme}
          onThemeSelect={(t) => setCurrentTheme(t)}
          onOpenSoundModal={() => setIsSoundModalOpen(true)}
        />

        {/* Section 3: Today (Dashboard) Feature Suite */}
        <TodayDashboardSection />

        {/* Section 4: Practice (Breathe, Heal & Sleep) */}
        <PracticeSection />

        {/* Section 5: Journal & Multi-Scale Trend Analytics */}
        <JournalSection />

        {/* Section 6: Clinical Telehealth (Agora RTC) */}
        <TherapySection />

        {/* Section 7: Play & Sensory Companions */}
        <PlayCompanionsSection />

        {/* Section 8: Focus Desk Clock & StandBy Mode */}
        <DeskClockSection onOpenFullscreenModal={() => setIsClockModalOpen(true)} />

        {/* Section 9: DoomScroll Breaker (Digital Wellbeing) */}
        <DoomBreakerSection />

        {/* Section 10: Sensory Acoustics & Soundboard */}
        <SoundboardSection />

        {/* Section 11: Profile, Safety & 24/7 Crisis Lifeline */}
        <ProfileLifelineSection />

        {/* Section 12: Wellness Library & Mindful Science Guides */}
        <WellnessLibrarySection />

        {/* Section 13: The 11 Living Canvas Ambient Themes Matrix */}
        <LivingThemesMatrix
          currentTheme={currentTheme}
          onThemeSelect={(t) => setCurrentTheme(t)}
        />
      </main>

      {/* Footer */}
      <Footer />
        </>
      )}

      {/* Fullscreen Modals */}
      <StandByClockModal
        isOpen={isClockModalOpen}
        onClose={() => setIsClockModalOpen(false)}
      />

      <SoundscapesModal
        isOpen={isSoundModalOpen}
        onClose={() => setIsSoundModalOpen(false)}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        user={currentUser}
      />
    </div>
  );
};

export default App;
