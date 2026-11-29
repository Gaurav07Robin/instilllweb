import React, { useState, useEffect } from 'react';
import { Video, Mic, MicOff, VideoOff, Star, ShieldCheck, PhoneCall, UserCheck, Stethoscope, UserPlus, CheckCircle2, Clock, FileText, ArrowRight } from 'lucide-react';
import { AdaptiveScreenshotFrame } from './AdaptiveScreenshotFrame';
import { soundEngine } from '../utils/audio';
import { TherapistOnboardingModal } from './TherapistOnboardingModal';
import { subscribeToTherapists, TherapistRecord } from '../lib/firebase';

export const TherapySection: React.FC = () => {
  const [role, setRole] = useState<'client' | 'therapist' | 'onboard'>('client');
  const [isCallActive, setIsCallActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [liveTherapists, setLiveTherapists] = useState<TherapistRecord[]>([]);

  // Default featured clinicians
  const defaultTherapists = [
    {
      id: 'dr_elena_vance',
      name: 'Dr. Elena Vance, PsyD',
      title: 'Clinical Neuro-Psychologist',
      specialty: 'Trauma & Autonomic Regulation',
      rate: '$160 / 50 min',
      rating: '4.98 (124 reviews)',
      bio: 'Specializing in polyvagal autonomic stabilization, EMDR somatic therapy, and mindfulness-based cognitive healing.',
      avatarBg: 'bg-pop-lime text-pop-forest border-pop-forest',
      status: 'active' as const,
    },
    {
      id: 'marcus_sterling',
      name: 'Marcus Sterling, LMFT',
      title: 'Licensed Somatic Therapist',
      specialty: 'High-Stress Anxiety & Burnout',
      rate: '$140 / 50 min',
      rating: '4.95 (98 reviews)',
      bio: 'Helping high-performance founders and creatives dismantle chronic tension and build sustainable mental presence.',
      avatarBg: 'bg-pop-periwinkle text-slate-900 border-blue-400',
      status: 'active' as const,
    },
  ];

  // Subscribe to real-time Firestore therapists
  useEffect(() => {
    const unsubscribe = subscribeToTherapists((records) => {
      setLiveTherapists(records);
    });
    return () => unsubscribe();
  }, []);

  // Listen for global onboarding trigger events & URL hash
  useEffect(() => {
    const handleOpen = () => {
      setIsOnboardingOpen(true);
      setRole('onboard');
    };
    const handleHash = () => {
      if (window.location.hash.includes('onboard') || window.location.search.includes('onboard')) {
        handleOpen();
      }
    };
    handleHash();
    window.addEventListener('open-therapist-onboarding', handleOpen);
    window.addEventListener('hashchange', handleHash);
    return () => {
      window.removeEventListener('open-therapist-onboarding', handleOpen);
      window.removeEventListener('hashchange', handleHash);
    };
  }, []);

  // Merge default therapists with real-time Firestore onboarded clinicians
  const combinedTherapists = [
    ...defaultTherapists,
    ...liveTherapists.map((rec) => {
      const displayRate = rec.rate || rec.hourlyRate || 140;
      const displayTitle = rec.title || rec.credentials || 'Licensed Practitioner';
      const displaySpecialty = rec.specialties && rec.specialties.length > 0
        ? rec.specialties.join(' • ')
        : (rec.credentials ? `${rec.credentials} • Telehealth` : 'Somatic Care');
      return {
        id: rec.id,
        name: rec.name || 'Practitioner',
        title: displayTitle,
        specialty: displaySpecialty,
        rate: `$${displayRate} / 50 min`,
        rating: rec.rating || '5.0 (Verified Clinician)',
        bio: rec.bio || 'Compassionate mental wellbeing support and somatic guidance.',
        avatarBg: rec.avatarBg || 'bg-pop-yellow text-slate-900 border-amber-400',
        status: rec.status || 'active',
      };
    }),
  ];

  return (
    <section id="telehealth" className="py-24 px-4 sm:px-8 relative bg-pop-cream text-slate-900 overflow-hidden border-b border-slate-100">
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-mono font-bold tracking-wider uppercase bg-pop-yellow text-slate-900 border border-slate-900/15 shadow-cartoon-sm mb-4">
            <span>🩺 Mindful Care</span>
            <span>•</span>
            <span>Clinical Consultations</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-sans font-extrabold tracking-tight mb-4 text-slate-900">
            Clinical Telehealth & Somatic Therapy
          </h2>
          <p className="text-slate-600 text-base sm:text-lg font-normal leading-relaxed">
            Encrypted HD video consultations with licensed clinicians, integrated directly with
            instilll biometric telemetry and bilateral audio protocols.
          </p>

          {/* 3-Way Perspective Selector & High-Contrast Onboard Action */}
          <div className="flex flex-wrap justify-center items-center gap-3 sm:gap-4 mt-8">
            <div className="inline-flex flex-wrap justify-center items-center gap-1.5 sm:gap-2 p-1.5 rounded-3xl sm:rounded-full bg-white border-2 border-slate-900/15 shadow-cartoon-sm" role="group" aria-label="Telehealth perspective selector">
              <button
                type="button"
                onClick={() => {
                  setRole('client');
                  soundEngine.playStepClick();
                }}
                aria-label="Switch to Client View"
                data-cursor="pointer"
                className={`px-4 xs:px-5 py-2.5 rounded-full text-xs font-bold tracking-wider uppercase transition-all flex items-center gap-2 ${
                  role === 'client'
                    ? 'bg-pop-lime text-pop-forest border border-pop-forest shadow-sm'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                <UserCheck className="w-4 h-4" />
                <span>Client View</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRole('therapist');
                  soundEngine.playStepClick();
                }}
                aria-label="Switch to Therapist View"
                data-cursor="pointer"
                className={`px-4 xs:px-5 py-2.5 rounded-full text-xs font-bold tracking-wider uppercase transition-all flex items-center gap-2 ${
                  role === 'therapist'
                    ? 'bg-pop-yellow text-slate-900 border border-amber-400 shadow-sm'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                <Stethoscope className="w-4 h-4" />
                <span>Therapist View</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRole('onboard');
                  setIsOnboardingOpen(true);
                  soundEngine.playBreatheBell();
                }}
                aria-label="Switch to Therapist Onboarding"
                data-cursor="pointer"
                className={`px-4 xs:px-5 py-2.5 rounded-full text-xs font-bold tracking-wider uppercase transition-all flex items-center gap-2 ${
                  role === 'onboard'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100'
                }`}
              >
                <UserPlus className="w-4 h-4" />
                <span>Onboard as Therapist</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playBreatheBell();
                setIsOnboardingOpen(true);
              }}
              aria-label="Onboard as a Licensed Clinician"
              data-cursor="pointer"
              className="px-6 py-2.5 rounded-full bg-pop-lime text-pop-forest border-2 border-pop-forest hover:bg-lime-300 text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 shadow-cartoon hover:scale-105"
            >
              <UserPlus className="w-4 h-4" />
              <span>Onboard Therapist</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        {role === 'onboard' ? (
          /* Inline Onboarding View */
          <div className="max-w-4xl mx-auto bg-white rounded-3xl p-6 sm:p-10 border-2 border-pop-forest shadow-cartoon">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-6 border-b border-slate-100">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-pop-lime text-pop-forest border-2 border-pop-forest flex items-center justify-center font-bold text-xl shadow-cartoon-sm">
                  <Stethoscope className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-2xl font-extrabold text-slate-900">Clinician Onboarding Application</h3>
                  <p className="text-xs text-slate-600 font-mono">Verified Credentialing • Cloud Firestore & Vercel API Synchronization</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playBreatheBell();
                  setIsOnboardingOpen(true);
                }}
                className="px-6 py-3 rounded-full bg-pop-lime text-pop-forest border-2 border-pop-forest font-bold text-xs uppercase tracking-wider hover:bg-lime-300 transition-all shadow-cartoon-sm flex items-center gap-2 self-start sm:self-auto"
              >
                <UserPlus className="w-4 h-4" />
                <span>Launch Application Wizard</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-mono font-bold text-pop-forest uppercase mb-1">Step 1</div>
                <div className="font-bold text-sm text-slate-900 mb-1">Clinical Credentials</div>
                <div className="text-xs text-slate-600 leading-relaxed">License number, state jurisdiction, PsyD/LMFT/LCSW title verification.</div>
              </div>
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-mono font-bold text-pop-forest uppercase mb-1">Step 2</div>
                <div className="font-bold text-sm text-slate-900 mb-1">Somatic Modalities</div>
                <div className="text-xs text-slate-600 leading-relaxed">Select specializations: EMDR, Vagal Tone, Burnout, Sleep & Grounding.</div>
              </div>
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-mono font-bold text-pop-forest uppercase mb-1">Step 3</div>
                <div className="font-bold text-sm text-slate-900 mb-1">Set Rates & Go Live</div>
                <div className="text-xs text-slate-600 leading-relaxed">Configure your 50-minute fee ($30 - $1,000/hr) and client booking link.</div>
              </div>
            </div>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playBreatheBell();
                  setIsOnboardingOpen(true);
                }}
                className="px-8 py-4 rounded-full bg-slate-950 text-white font-bold text-sm uppercase tracking-wider hover:bg-slate-800 transition-all shadow-cartoon flex items-center gap-2.5 mx-auto"
              >
                <UserPlus className="w-5 h-5 text-pop-lime" />
                <span>Open Full Onboarding Form</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : role === 'client' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Therapist Directory */}
            <div className="lg:col-span-6 flex flex-col gap-5">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className="text-xl font-bold text-slate-900">Certified Clinical Directory</h3>
                  <p className="text-xs text-slate-500 font-mono">
                    {combinedTherapists.length} Licensed Practitioners • Live Firestore Sync
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playBreatheBell();
                    setIsOnboardingOpen(true);
                  }}
                  className="px-3.5 py-1.5 rounded-full bg-pop-lime text-pop-forest border border-pop-forest text-xs font-bold font-mono hover:bg-lime-300 transition-all flex items-center gap-1 shadow-sm"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Onboard Therapist</span>
                </button>
              </div>

              {combinedTherapists.map((doc) => (
                <div
                  key={doc.id}
                  className="bg-white rounded-3xl p-6 sm:p-7 border-2 border-slate-900/10 shadow-cartoon-sm hover:border-pop-forest transition-all"
                >
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="flex items-center gap-3.5">
                      <div className={`w-14 h-14 rounded-2xl ${doc.avatarBg} border-2 flex items-center justify-center font-bold text-xl shadow-cartoon-sm flex-shrink-0`}>
                        {doc.name.replace(/^(Dr\.|Mr\.|Ms\.|Mrs\.)\s*/i, '')[0] || 'C'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-base font-bold text-slate-900">{doc.name}</h4>
                          {doc.status === 'pending_verification' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-mono font-bold">
                              <Clock className="w-3 h-3" />
                              <span>New Application</span>
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 font-semibold">{doc.title}</div>
                        <div className="text-[11px] text-pop-forest font-bold font-mono mt-0.5">{doc.specialty}</div>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <div className="text-sm font-bold text-slate-900">{doc.rate}</div>
                      <div className="flex items-center gap-1 text-xs text-amber-500 font-bold justify-end">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        <span>{doc.rating}</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed mb-4">{doc.bio}</p>

                  <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-3 pt-3 border-t border-slate-100">
                    <span className="text-xs text-slate-500 flex items-center gap-1 font-medium">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" /> HIPAA Compliant
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCallActive(true);
                        soundEngine.playKalimba(3);
                      }}
                      aria-label={`Start video consultation with ${doc.name}`}
                      data-cursor="pointer"
                      className="px-5 py-2.5 rounded-full bg-slate-950 text-white text-xs font-bold hover:bg-slate-800 transition-colors flex items-center justify-center gap-1.5 shadow-cartoon-sm w-full xs:w-auto"
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>Start Video Consult</span>
                    </button>
                  </div>
                </div>
              ))}

              {/* Onboarding Callout Card */}
              <div className="p-5 rounded-3xl bg-pop-lime/30 border-2 border-pop-forest/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-2 shadow-cartoon-sm">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Are you a licensed clinician?</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Join our HIPAA-compliant network, set your own rates, and connect with clients seeking autonomic regulation.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playBreatheBell();
                    setIsOnboardingOpen(true);
                  }}
                  className="px-5 py-2.5 rounded-full bg-pop-lime text-pop-forest border-2 border-pop-forest text-xs font-bold whitespace-nowrap hover:bg-lime-300 transition-colors shadow-cartoon-sm flex items-center gap-1.5"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Onboard as Therapist</span>
                </button>
              </div>
            </div>

            {/* Live Video Consultation Mockup */}
            <div className="lg:col-span-6 flex flex-col items-center sticky top-28">
              <div className="w-full max-w-md rounded-[40px] bg-white p-4 border-2 border-slate-900/15 shadow-cartoon relative overflow-hidden">
                <div className="relative aspect-[9/13] rounded-[30px] overflow-hidden bg-slate-900 border border-slate-800 flex flex-col justify-between p-4">
                  {/* Doctor Video Stream */}
                  <div className="absolute inset-0 bg-gradient-to-b from-slate-800 via-slate-900 to-black flex items-center justify-center">
                    <div className="flex flex-col items-center text-center p-6">
                      <div className="w-24 h-24 rounded-full bg-pop-lime border-4 border-pop-forest flex items-center justify-center text-3xl font-bold text-pop-forest shadow-2xl mb-3">
                        E
                      </div>
                      <span className="text-base font-bold text-white">Dr. Elena Vance, PsyD</span>
                      <span className="text-xs text-pop-lime font-mono mt-0.5">Speaking • EMDR Phase 2</span>
                    </div>
                  </div>

                  {/* Header */}
                  <div className="relative z-10 flex items-center justify-between">
                    <div className="px-3 py-1 rounded-full bg-black/60 backdrop-blur-md text-xs font-mono text-pop-lime flex items-center gap-1.5 border border-white/10">
                      <span className="w-2 h-2 rounded-full bg-pop-lime animate-pulse" />
                      <span>06:24</span>
                    </div>
                    <div className="px-3 py-1 rounded-full bg-black/60 backdrop-blur-md text-[11px] font-mono text-slate-300 border border-white/10">
                      Agora RTC HD
                    </div>
                  </div>

                  {/* PiP */}
                  <div className="relative z-10 self-end w-24 h-32 rounded-2xl bg-slate-800 border-2 border-white/20 overflow-hidden shadow-lg flex items-center justify-center">
                    <span className="text-[10px] text-slate-300 font-mono">You (Self)</span>
                  </div>

                  {/* Controls */}
                  <div className="relative z-10 p-2.5 rounded-full bg-black/70 backdrop-blur-md border border-white/20 flex items-center justify-center gap-3 mx-auto shadow-2xl" role="toolbar" aria-label="Video call controls">
                    <button
                      type="button"
                      onClick={() => {
                        setIsMuted(!isMuted);
                        soundEngine.playStepClick();
                      }}
                      aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
                      data-cursor="pointer"
                      className={`p-3 rounded-full transition-colors ${
                        isMuted ? 'bg-rose-500 text-white' : 'bg-white/15 text-white'
                      }`}
                    >
                      {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsVideoOff(!isVideoOff);
                        soundEngine.playStepClick();
                      }}
                      aria-label={isVideoOff ? "Turn camera on" : "Turn camera off"}
                      data-cursor="pointer"
                      className={`p-3 rounded-full transition-colors ${
                        isVideoOff ? 'bg-rose-500 text-white' : 'bg-white/15 text-white'
                      }`}
                    >
                      {isVideoOff ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playBreatheBell();
                        setIsCallActive(false);
                      }}
                      aria-label="End video consultation call"
                      data-cursor="pointer"
                      className="px-5 py-3 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs uppercase flex items-center gap-1.5 shadow-lg"
                    >
                      <PhoneCall className="w-4 h-4" />
                      <span>End</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start max-w-6xl mx-auto">
            <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border-2 border-slate-900/10 shadow-cartoon-sm">
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
                <div>
                  <h3 className="text-xl font-bold text-slate-900">Practitioner Telehealth Portal</h3>
                  <p className="text-xs text-slate-600">Upcoming clinical consultations and synchronized client telemetry</p>
                </div>
                <span className="px-3.5 py-1.5 rounded-full bg-pop-yellow text-slate-900 text-xs font-mono font-bold">
                  Therapist Mode Active
                </span>
              </div>

              {/* Onboarding Quick Action Banner */}
              <div className="p-5 rounded-2xl bg-pop-lime/30 border-2 border-pop-forest/30 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-cartoon-sm">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-pop-lime text-pop-forest border border-pop-forest flex items-center justify-center font-bold">
                    <UserPlus className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Practitioner Onboarding System</h4>
                    <p className="text-xs text-slate-600">Submit new credential applications directly to Firestore & Vercel API.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playBreatheBell();
                    setIsOnboardingOpen(true);
                  }}
                  className="px-5 py-2.5 rounded-full bg-pop-lime text-pop-forest border-2 border-pop-forest text-xs font-bold uppercase tracking-wider hover:bg-lime-300 transition-colors shadow-cartoon-sm self-start sm:self-auto flex items-center gap-1.5"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Onboard Practitioner</span>
                </button>
              </div>

              <div className="space-y-4">
                {[
                  { client: 'Client #9482 (Anonymous)', time: '14:00 PM EST', status: 'In Waiting Room', trend: 'Anxiety elevated (HRV: 42ms)' },
                  { client: 'Client #8120 (Anonymous)', time: '15:30 PM EST', status: 'Scheduled', trend: 'Mood stable • 7-day streak' },
                ].map((item, idx) => (
                  <div key={idx} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-slate-900">{item.client}</div>
                      <div className="text-xs text-slate-600 font-mono">{item.time} • {item.trend}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCallActive(true);
                        soundEngine.playBreatheBell();
                      }}
                      aria-label={`Admit ${item.client} to video call`}
                      data-cursor="pointer"
                      className="px-5 py-2.5 rounded-full bg-slate-950 text-white text-xs font-bold shadow-cartoon-sm hover:bg-slate-800 transition-colors"
                    >
                      Admit to Video Call
                    </button>
                  </div>
                ))}
              </div>

              {/* Onboarded Practitioners Summary in Portal */}
              {liveTherapists.length > 0 && (
                <div className="mt-6 pt-6 border-t border-slate-100">
                  <h4 className="text-xs font-mono font-bold uppercase text-slate-500 mb-3">
                    Recently Onboarded Practitioners ({liveTherapists.length})
                  </h4>
                  <div className="space-y-2">
                    {liveTherapists.map((rec) => (
                      <div key={rec.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span className="font-bold text-slate-900">{rec.name}</span>
                          <span className="text-slate-500 font-mono">({rec.licenseState})</span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-pop-lime/50 text-pop-forest text-[10px] font-mono font-bold uppercase">
                          {rec.status || 'Pending'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 flex flex-col items-center">
              <AdaptiveScreenshotFrame
                src="./assets/screenshots/telehealth-role-select.jpeg"
                alt="instilll Telehealth Role Selection Screen"
                orientation="vertical"
                tiltDirection="right"
                glowColor="rgba(254, 214, 104, 0.45)"
                badge="Telehealth Mode Selection"
              />
            </div>
          </div>
        )}
      </div>

      {/* Therapist Onboarding Modal */}
      <TherapistOnboardingModal
        isOpen={isOnboardingOpen}
        onClose={() => setIsOnboardingOpen(false)}
        onSuccess={() => {
          // Re-fetch or auto-updated via Firestore listener
        }}
      />
    </section>
  );
};
