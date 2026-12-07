import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Wind, Music, Moon, Play, Pause, Volume2, CloudRain, Waves } from 'lucide-react';
import { AdaptiveScreenshotFrame } from './AdaptiveScreenshotFrame';
import { soundEngine } from '../utils/audio';
import { getOracleTrackById, ORACLE_AUDIO_TRACKS, stopAudioElement } from '../data/oracleAudio';

type PracticeMode = 'breathe' | 'heal' | 'sleep';
type BreathingPattern = 'box' | '478' | '46' | 'equal';

const breathingConfig: Record<BreathingPattern, { name: string; subtitle: string; phases: { name: string; dur: number }[] }> = {
  box: {
    name: 'Box Breathing',
    subtitle: 'Navy SEAL 4-4-4-4 equal autonomic stabilization',
    phases: [
      { name: 'Inhale', dur: 4 },
      { name: 'Hold', dur: 4 },
      { name: 'Exhale', dur: 4 },
      { name: 'Rest', dur: 4 },
    ],
  },
  478: {
    name: '4-7-8 Relaxing',
    subtitle: 'Vagus nerve stimulation for rapid stress dissipation',
    phases: [
      { name: 'Inhale', dur: 4 },
      { name: 'Hold', dur: 7 },
      { name: 'Exhale', dur: 8 },
    ],
  },
  46: {
    name: 'Slow 4-6 Calm',
    subtitle: 'Optimizes Heart Rate Variability (HRV)',
    phases: [
      { name: 'Inhale', dur: 4 },
      { name: 'Exhale', dur: 6 },
    ],
  },
  equal: {
    name: 'Equal Calm (5-5)',
    subtitle: 'Cardiorespiratory resonance coherence',
    phases: [
      { name: 'Inhale', dur: 5 },
      { name: 'Exhale', dur: 5 },
    ],
  },
};

export const PracticeSection: React.FC = () => {
  const [activeMode, setActiveMode] = useState<PracticeMode>('breathe');
  const [pattern, setPattern] = useState<BreathingPattern>('box');
  const [breatheTheme, setBreatheTheme] = useState<'light' | 'dark'>('light');
  const [healTheme, setHealTheme] = useState<'light' | 'dark'>('dark');
  const [isBreathingActive, setIsBreathingActive] = useState(false);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [phaseSecondsLeft, setPhaseSecondsLeft] = useState(4);

  const [mixerLevels, setMixerLevels] = useState<{ [key: string]: number }>({
    'Rain by Open Window': 65,
    'Ocean Wave 6s Wash': 45,
    'Patio Water Fountain': 50,
    'Mountain Wind': 30,
    'Night Rain & Insects': 20,
  });
  const [isMixerPlaying, setIsMixerPlaying] = useState(false);
  const mixerAudioMapRef = useRef<Record<string, HTMLAudioElement>>({});

  const [playingHealTrackId, setPlayingHealTrackId] = useState<string | null>(null);
  const healAudioRef = useRef<HTMLAudioElement | null>(null);

  const [selectedSleepScene, setSelectedSleepScene] = useState<number>(0);
  const [isSleepAudioPlaying, setIsSleepAudioPlaying] = useState(false);
  const sleepAudioRef = useRef<HTMLAudioElement | null>(null);

  const MIXER_TRACK_IDS: Record<string, string> = {
    'Rain by Open Window': 'rain-open-window',
    'Ocean Wave 6s Wash': 'ocean-wave-exhale',
    'Patio Water Fountain': 'patio-fountain',
    'Mountain Wind': 'mountain-wind',
    'Night Rain & Insects': 'night-insects-rain',
  };

  const healLibraryTracks = [
    getOracleTrackById('tibetan-singing-bowl'),
    getOracleTrackById('acoustic-tanpura'),
    getOracleTrackById('warm-cello'),
    getOracleTrackById('resting-heart-60bpm'),
  ].filter((t): t is NonNullable<typeof t> => Boolean(t));

  useEffect(() => {
    return () => {
      Object.values(mixerAudioMapRef.current).forEach((a) => stopAudioElement(a));
      stopAudioElement(healAudioRef.current);
      stopAudioElement(sleepAudioRef.current);
    };
  }, []);

  const stopAllMixer = () => {
    Object.values(mixerAudioMapRef.current).forEach((a) => {
      a.pause();
    });
    setIsMixerPlaying(false);
  };

  const toggleMixer = () => {
    if (isMixerPlaying) {
      stopAllMixer();
      return;
    }

    Object.entries(MIXER_TRACK_IDS).forEach(([channelName, trackId]) => {
      const track = getOracleTrackById(trackId);
      if (!track) return;
      const vol = (mixerLevels[channelName] ?? 0) / 100;
      let audio = mixerAudioMapRef.current[channelName];
      if (!audio) {
        audio = new Audio(track.url);
        audio.loop = true;
        mixerAudioMapRef.current[channelName] = audio;
      }
      audio.volume = vol;
      if (vol > 0) {
        audio.play().catch(() => {});
      }
    });
    setIsMixerPlaying(true);
  };

  const handleMixerChange = (channelName: string, val: number) => {
    setMixerLevels((prev) => ({ ...prev, [channelName]: val }));
    const audio = mixerAudioMapRef.current[channelName];
    if (audio) {
      audio.volume = val / 100;
      if (isMixerPlaying) {
        if (val > 0 && audio.paused) {
          audio.play().catch(() => {});
        } else if (val === 0 && !audio.paused) {
          audio.pause();
        }
      }
    }
  };

  const toggleHealTrack = async (trackId: string) => {
    const track = getOracleTrackById(trackId) || ORACLE_AUDIO_TRACKS[0];
    if (!track) return;

    if (playingHealTrackId === track.id && healAudioRef.current) {
      stopAudioElement(healAudioRef.current);
      healAudioRef.current = null;
      setPlayingHealTrackId(null);
      return;
    }

    stopAudioElement(healAudioRef.current);
    healAudioRef.current = null;

    const audio = new Audio(track.url);
    audio.loop = true;
    healAudioRef.current = audio;
    audio.onended = () => {
      if (healAudioRef.current === audio) setPlayingHealTrackId(null);
    };
    audio.onerror = () => {
      if (healAudioRef.current === audio) setPlayingHealTrackId(null);
    };

    try {
      await audio.play();
      if (healAudioRef.current === audio) setPlayingHealTrackId(track.id);
    } catch {
      if (healAudioRef.current === audio) setPlayingHealTrackId(null);
    }
  };

  const toggleSleepSceneAudio = async (sceneIdx: number) => {
    const scene = sleepScenes[sceneIdx];
    const track = getOracleTrackById(scene.trackId);
    if (!track) return;

    if (selectedSleepScene === sceneIdx && isSleepAudioPlaying && sleepAudioRef.current) {
      stopAudioElement(sleepAudioRef.current);
      sleepAudioRef.current = null;
      setIsSleepAudioPlaying(false);
      return;
    }

    stopAudioElement(sleepAudioRef.current);
    sleepAudioRef.current = null;

    const audio = new Audio(track.url);
    audio.loop = true;
    sleepAudioRef.current = audio;
    audio.onended = () => {
      if (sleepAudioRef.current === audio) setIsSleepAudioPlaying(false);
    };
    audio.onerror = () => {
      if (sleepAudioRef.current === audio) setIsSleepAudioPlaying(false);
    };

    try {
      await audio.play();
      if (sleepAudioRef.current === audio) setIsSleepAudioPlaying(true);
    } catch {
      if (sleepAudioRef.current === audio) setIsSleepAudioPlaying(false);
    }
  };

  const currentPatternConfig = breathingConfig[pattern];
  const currentPhase = currentPatternConfig.phases[phaseIndex];

  useEffect(() => {
    if (!isBreathingActive) return;

    const timer = setInterval(() => {
      setPhaseSecondsLeft((prev) => {
        if (prev <= 1) {
          const nextIndex = (phaseIndex + 1) % currentPatternConfig.phases.length;
          setPhaseIndex(nextIndex);
          soundEngine.playBreatheBell();
          return currentPatternConfig.phases[nextIndex].dur;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isBreathingActive, phaseIndex, currentPatternConfig]);

  const toggleBreathing = () => {
    if (!isBreathingActive) {
      soundEngine.playBreatheBell();
      setPhaseIndex(0);
      setPhaseSecondsLeft(currentPatternConfig.phases[0].dur);
      setIsBreathingActive(true);
    } else {
      setIsBreathingActive(false);
    }
  };

  const sleepScenes = [
    {
      id: 'rain',
      trackId: 'rain-open-window',
      name: 'Rain on Window',
      desc: 'Streaking raindrops on cold glass with gentle rhythmic rainfall outside.',
      img: './assets/screenshots/art-sleep-moonlight.jpeg',
      icon: CloudRain,
      ambientColor: 'rgba(143, 168, 255, 0.4)',
    },
    {
      id: 'pond',
      trackId: 'night-insects-rain',
      name: 'Lotus Pond Bridge',
      desc: 'Moonlit waters with seamless night insects and soft nocturnal rain.',
      img: './assets/screenshots/art-nature-pond.jpeg',
      icon: Waves,
      ambientColor: 'rgba(210, 245, 108, 0.45)',
    },
    {
      id: 'breeze',
      trackId: 'mountain-wind',
      name: 'Summer Breeze Meadow',
      desc: 'Gentle high-altitude wind gusts rustling leaves under rolling clouds.',
      img: './assets/screenshots/art-tree-breeze.jpeg',
      icon: Wind,
      ambientColor: 'rgba(254, 214, 104, 0.45)',
    },
  ];

  return (
    <section id="practice" className="py-24 px-4 sm:px-8 relative bg-pop-cream text-slate-900 overflow-hidden border-b border-slate-100">
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-mono font-bold tracking-wider uppercase bg-pop-periwinkle text-slate-900 border border-slate-900/15 shadow-cartoon-sm mb-4">
            <span>🌬️ Vagal Rhythm</span>
            <span>•</span>
            <span>Bio-Responsive Breathwork</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-sans font-extrabold tracking-tight mb-4 text-slate-900">
            Practice: Breathe, Heal & Sleep
          </h2>
          <p className="text-slate-600 text-base sm:text-lg font-normal leading-relaxed">
            Science-backed vagal toning, acoustic solfeggio therapy, and restorative dreamscapes
            engineered for effortless nervous system regulation.
          </p>

          {/* Mode Switcher Tabs */}
          <div className="inline-flex flex-wrap justify-center items-center gap-1.5 sm:gap-2 p-1.5 rounded-3xl sm:rounded-full bg-white border-2 border-slate-900/10 mt-8 shadow-cartoon-sm">
            <button
              onClick={() => {
                setActiveMode('breathe');
                soundEngine.playScrubTick();
              }}
              data-cursor="pointer"
              className={`px-3.5 xs:px-5 py-2 rounded-full text-xs font-bold tracking-wider uppercase transition-all flex items-center gap-2 ${
                activeMode === 'breathe'
                  ? 'bg-pop-lime text-pop-forest border border-pop-forest shadow-sm'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              <Wind className="w-3.5 h-3.5" />
              <span>Breathe</span>
            </button>

            <button
              onClick={() => {
                setActiveMode('heal');
                soundEngine.playScrubTick();
              }}
              data-cursor="pointer"
              className={`px-3.5 xs:px-5 py-2 rounded-full text-xs font-bold tracking-wider uppercase transition-all flex items-center gap-2 ${
                activeMode === 'heal'
                  ? 'bg-pop-lavender text-purple-950 border border-purple-400 shadow-sm'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              <span>Heal</span>
            </button>

            <button
              onClick={() => {
                setActiveMode('sleep');
                soundEngine.playScrubTick();
              }}
              data-cursor="pointer"
              className={`px-3.5 xs:px-5 py-2 rounded-full text-xs font-bold tracking-wider uppercase transition-all flex items-center gap-2 ${
                activeMode === 'sleep'
                  ? 'bg-pop-periwinkle text-slate-900 border border-blue-400 shadow-sm'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Sleep</span>
            </button>
          </div>
        </div>

        {/* Tab 1: Breathe Mode */}
        {activeMode === 'breathe' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center animate-in fade-in duration-500">
            {/* Left: Interactive Liquid Glass Bubble Orb */}
            <div className="lg:col-span-7 flex flex-col items-center">
              {/* Pattern Selector */}
              <div className="flex flex-wrap justify-center gap-2 mb-8 w-full max-w-lg">
                {(Object.keys(breathingConfig) as BreathingPattern[]).map((key) => (
                  <button
                    key={key}
                    onClick={() => {
                      setPattern(key);
                      setPhaseIndex(0);
                      setPhaseSecondsLeft(breathingConfig[key].phases[0].dur);
                      soundEngine.playStepClick();
                    }}
                    data-cursor="pointer"
                    className={`px-3 xs:px-4 py-2 rounded-2xl text-xs font-mono font-bold transition-all cartoon-sticker ${
                      pattern === key
                        ? 'bg-pop-lime text-pop-forest border-2 border-pop-forest shadow-cartoon-sm'
                        : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
                    }`}
                  >
                    {breathingConfig[key].name}
                  </button>
                ))}
              </div>

              {/* The Liquid Glass Bubble Orb */}
              <div className="relative w-64 h-64 xs:w-72 xs:h-72 sm:w-80 sm:h-80 flex items-center justify-center mb-8">
                {/* Outer Breathing Aura */}
                <motion.div
                  animate={{
                    scale:
                      isBreathingActive && currentPhase.name === 'Inhale'
                        ? 1.25
                        : isBreathingActive && currentPhase.name === 'Exhale'
                        ? 0.95
                        : 1.08,
                    opacity: isBreathingActive ? 0.7 : 0.35,
                  }}
                  transition={{
                    duration: isBreathingActive ? currentPhase.dur : 3,
                    ease: 'easeInOut',
                  }}
                  className="absolute inset-0 rounded-full bg-gradient-to-tr from-pop-lime via-pop-periwinkle to-pop-yellow blur-2xl pointer-events-none"
                />

                {/* Glass Meniscus Orb Sphere */}
                <motion.button
                  onClick={toggleBreathing}
                  data-cursor="visualizer"
                  aria-label={isBreathingActive ? "Stop breathing exercise" : "Start breathing exercise"}
                  animate={{
                    scale:
                      isBreathingActive && currentPhase.name === 'Inhale'
                        ? 1.15
                        : isBreathingActive && currentPhase.name === 'Exhale'
                        ? 0.88
                        : 1,
                  }}
                  transition={{
                    duration: isBreathingActive ? currentPhase.dur : 2,
                    ease: 'easeInOut',
                  }}
                  className="relative w-64 h-64 rounded-full bg-white/90 border-4 border-pop-forest shadow-cartoon flex flex-col items-center justify-center p-6 cursor-pointer group overflow-hidden"
                >
                  {/* Internal Liquid Level Simulation */}
                  <motion.div
                    animate={{
                      height:
                        isBreathingActive && currentPhase.name === 'Inhale'
                          ? '75%'
                          : isBreathingActive && currentPhase.name === 'Exhale'
                          ? '25%'
                          : '45%',
                    }}
                    transition={{
                      duration: isBreathingActive ? currentPhase.dur : 2,
                      ease: 'easeInOut',
                    }}
                    className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-pop-lime via-emerald-200/50 to-transparent backdrop-blur-sm pointer-events-none rounded-b-full"
                  />

                  {/* Specular Glint */}
                  <div className="absolute top-4 left-6 w-16 h-8 rounded-full bg-white/60 blur-[2px] transform -rotate-30 pointer-events-none" />

                  {/* Content inside Orb */}
                  <div className="relative z-10 flex flex-col items-center text-center">
                    <span className="text-5xl font-sans font-extrabold text-slate-900 mb-1">
                      {isBreathingActive ? phaseSecondsLeft : '4'}
                    </span>
                    <span className="text-sm font-bold tracking-widest uppercase text-pop-forest px-3 py-1 rounded-full bg-pop-lime/60">
                      {isBreathingActive ? currentPhase.name : 'Tap to Start'}
                    </span>
                    <span className="text-xs text-slate-600 font-medium mt-2">
                      {isBreathingActive ? 'Tap bubble to pause' : 'Bilateral acoustic rhythm'}
                    </span>
                  </div>
                </motion.button>
              </div>

              <div className="text-center max-w-md">
                <h3 className="text-base font-bold text-slate-900 mb-1">{currentPatternConfig.name}</h3>
                <p className="text-xs text-slate-600">{currentPatternConfig.subtitle}</p>
              </div>
            </div>

            {/* Right: Actual Breathe Screen Mockup with Light/Dark Theme Switcher */}
            <div className="lg:col-span-5 flex flex-col items-center">
              <div className="flex items-center gap-1.5 p-1.5 rounded-full bg-white border-2 border-slate-900/10 shadow-cartoon-sm mb-4">
                <button
                  type="button"
                  onClick={() => {
                    setBreatheTheme('light');
                    soundEngine.playStepClick();
                  }}
                  className={`px-3.5 py-1 text-xs font-bold rounded-full transition-all ${
                    breatheTheme === 'light'
                      ? 'bg-pop-lime text-pop-forest border border-pop-forest shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Day Vagus (CW)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBreatheTheme('dark');
                    soundEngine.playStepClick();
                  }}
                  className={`px-3.5 py-1 text-xs font-bold rounded-full transition-all ${
                    breatheTheme === 'dark'
                      ? 'bg-pop-lime text-pop-forest border border-pop-forest shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Night Calm (FW)
                </button>
              </div>

              <AdaptiveScreenshotFrame
                src={
                  breatheTheme === 'light'
                    ? './assets/screenshots/breathe-light.jpeg'
                    : './assets/screenshots/breathe-dark.jpeg'
                }
                alt={`instilll Breathe Screen - ${breatheTheme} mode`}
                orientation="vertical"
                tiltDirection="right"
                glowColor={breatheTheme === 'light' ? 'rgba(210, 245, 108, 0.45)' : 'rgba(143, 168, 255, 0.45)'}
                badge={breatheTheme === 'light' ? 'BreatheScreen • Day' : 'BreatheScreen • Night'}
                hotspots={[
                  {
                    x: 50,
                    y: 52,
                    label: 'Liquid Meniscus Bubble',
                    detail: 'Dynamic harmonic wave oscillations synchronizing lungs with parasympathetic tone.',
                  },
                  {
                    x: 50,
                    y: 26,
                    label: 'Protocol Switcher',
                    detail: 'Box Breathing, 4-7-8 Relaxing, and HRV resonance protocols.',
                  },
                ]}
              />
            </div>
          </div>
        )}

        {/* Tab 2: Heal Mode */}
        {activeMode === 'heal' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center animate-in fade-in duration-500">
            <div className="lg:col-span-7 flex flex-col gap-6">
              <div className="bg-white rounded-3xl p-6 sm:p-7 border-2 border-slate-900/10 shadow-cartoon-sm">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">5-Channel Cloud Nature Mixer</h3>
                    <p className="text-xs text-slate-500">Live Oracle Cloud spatial nature ambiences for deep autonomic calm</p>
                  </div>
                  <button
                    onClick={toggleMixer}
                    data-cursor="pointer"
                    className={`px-4 py-1.5 rounded-full text-xs font-bold font-mono border flex items-center gap-1.5 transition-colors ${
                      isMixerPlaying
                        ? 'bg-pop-lime text-pop-forest border-pop-forest'
                        : 'bg-pop-lavender text-purple-950 border-purple-300'
                    }`}
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>{isMixerPlaying ? 'Stop Mix' : 'Play Mix'}</span>
                  </button>
                </div>

                <div className="space-y-4">
                  {Object.entries(mixerLevels).map(([name, level]) => (
                    <div key={name} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-800 font-bold">{name}</span>
                        <span className="font-mono font-bold text-purple-800">{level}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={level}
                        aria-label={`Mixer volume for ${name}`}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          handleMixerChange(name, val);
                        }}
                        className="w-full accent-purple-600 cursor-pointer h-2 bg-slate-100 rounded-lg appearance-none"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Cloud Acoustic Tracks */}
              <div className="bg-white rounded-3xl p-6 border-2 border-slate-900/10 shadow-cartoon-sm space-y-3">
                <h3 className="text-sm font-bold text-slate-900 mb-2">Therapeutic Cloud Audio Library</h3>
                {healLibraryTracks.map((track) => {
                  const isPlaying = playingHealTrackId === track.id;
                  return (
                    <div
                      key={track.id}
                      className={`p-3.5 rounded-2xl border flex items-center justify-between transition-colors ${
                        isPlaying
                          ? 'bg-purple-50 border-purple-300'
                          : 'bg-slate-50 hover:bg-purple-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => toggleHealTrack(track.id)}
                          data-cursor="pointer"
                          aria-label={`${isPlaying ? 'Pause' : 'Play'} audio track ${track.title}`}
                          className="w-8 h-8 rounded-full bg-pop-lavender text-purple-900 flex items-center justify-center hover:scale-110 transition-transform shadow-sm min-w-[32px] min-h-[32px]"
                        >
                          {isPlaying ? (
                            <Pause className="w-3.5 h-3.5 fill-current" />
                          ) : (
                            <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                          )}
                        </button>
                        <div>
                          <div className="text-xs font-bold text-slate-900">{track.title}</div>
                          <div className="text-[11px] text-slate-600">{track.subtitle}</div>
                        </div>
                      </div>
                      <span className="text-xs font-mono font-bold text-slate-700">{track.format}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col items-center">
              <div className="flex items-center gap-1.5 p-1.5 rounded-full bg-white border-2 border-slate-900/10 shadow-cartoon-sm mb-4">
                <button
                  type="button"
                  onClick={() => {
                    setHealTheme('light');
                    soundEngine.playStepClick();
                  }}
                  className={`px-3.5 py-1 text-xs font-bold rounded-full transition-all ${
                    healTheme === 'light'
                      ? 'bg-pop-lime text-pop-forest border border-pop-forest shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Acoustic Day (CW)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHealTheme('dark');
                    soundEngine.playStepClick();
                  }}
                  className={`px-3.5 py-1 text-xs font-bold rounded-full transition-all ${
                    healTheme === 'dark'
                      ? 'bg-pop-lime text-pop-forest border border-pop-forest shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Obsidian Night (FW)
                </button>
              </div>

              <AdaptiveScreenshotFrame
                src={
                  healTheme === 'light'
                    ? './assets/screenshots/heal-light.jpeg'
                    : './assets/screenshots/heal-dark.jpeg'
                }
                alt={`instilll Heal Bilateral Music Screen - ${healTheme} mode`}
                orientation="vertical"
                tiltDirection="left"
                glowColor={healTheme === 'light' ? 'rgba(210, 245, 108, 0.45)' : 'rgba(203, 180, 245, 0.45)'}
                badge={healTheme === 'light' ? 'Heal Mode • Acoustic Day' : 'Heal Mode • EMDR Night'}
              />
            </div>
          </div>
        )}

        {/* Tab 3: Sleep Mode (Showcases the Cartoon Vector Art) */}
        {activeMode === 'sleep' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center animate-in fade-in duration-500">
            <div className="lg:col-span-6 flex flex-col gap-4">
              <div className="bg-white rounded-3xl p-6 sm:p-7 border-2 border-slate-900/10 shadow-cartoon-sm">
                <h3 className="text-2xl font-sans font-extrabold text-slate-900 mb-2">Restorative Sleep Landscapes</h3>
                <p className="text-xs text-slate-600 leading-relaxed mb-6">
                  Select an ambient dreamscape crafted with rich vector art and binaural nighttime audio
                  to effortlessly slip into deep REM sleep.
                </p>

                <div className="space-y-3">
                  {sleepScenes.map((scene, idx) => {
                    const Icon = scene.icon;
                    const isActiveScene = selectedSleepScene === idx;
                    const isPlayingThis = isActiveScene && isSleepAudioPlaying;
                    return (
                      <button
                        key={scene.id}
                        onClick={() => {
                          setSelectedSleepScene(idx);
                          toggleSleepSceneAudio(idx);
                        }}
                        data-cursor="pointer"
                        className={`w-full p-4 rounded-2xl text-left transition-all flex items-start justify-between gap-4 cartoon-sticker ${
                          isActiveScene
                            ? 'bg-pop-periwinkle/30 border-2 border-slate-900 shadow-cartoon'
                            : 'bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-start gap-4">
                          <div className="p-2.5 rounded-xl bg-white text-pop-forest shadow-sm mt-0.5 border border-slate-200">
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="text-sm font-bold text-slate-900">{scene.name}</div>
                            <div className="text-xs text-slate-600 leading-relaxed mt-0.5">{scene.desc}</div>
                          </div>
                        </div>
                        <span className="px-3 py-1.5 rounded-full bg-white border border-slate-200 text-[11px] font-mono font-bold text-slate-800 flex items-center gap-1.5 flex-shrink-0 mt-1">
                          {isPlayingThis ? (
                            <>
                              <Pause className="w-3 h-3 fill-current" />
                              <span>Pause</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3 h-3 fill-current" />
                              <span>Play</span>
                            </>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col items-center">
              <AdaptiveScreenshotFrame
                src={sleepScenes[selectedSleepScene].img}
                alt={sleepScenes[selectedSleepScene].name}
                orientation="vertical"
                tiltDirection="right"
                glowColor={sleepScenes[selectedSleepScene].ambientColor}
                badge={sleepScenes[selectedSleepScene].name}
              />
              <p className="mt-4 text-xs font-mono font-bold text-slate-600 text-center">
                Original vector artwork designed for instilll’s restorative sleep immersion.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
