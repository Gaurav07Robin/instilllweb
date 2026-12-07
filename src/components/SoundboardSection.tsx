import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Volume2, Music, Waves, Wind, Radio, Play, Pause, AlertCircle } from 'lucide-react';
import {
  ORACLE_AUDIO_TRACKS,
  OracleAudioTrack,
  OracleAudioCategory,
  fetchOracleAudioCatalog,
  stopAudioElement,
} from '../data/oracleAudio';

type FilterCategory = 'all' | OracleAudioCategory;

export const SoundboardSection: React.FC = () => {
  const [tracks, setTracks] = useState<OracleAudioTrack[]>(ORACLE_AUDIO_TRACKS);
  const [selectedCategory, setSelectedCategory] = useState<FilterCategory>('all');
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const [loadingTrackId, setLoadingTrackId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchOracleAudioCatalog().then((catalog) => {
      if (!cancelled) {
        setTracks(catalog);
      }
    });
    return () => {
      cancelled = true;
      stopAudioElement(audioRef.current);
      audioRef.current = null;
    };
  }, []);

  const togglePlayTrack = async (track: OracleAudioTrack) => {
    setErrorMessage(null);

    if ((playingTrackId === track.id || loadingTrackId === track.id) && audioRef.current) {
      stopAudioElement(audioRef.current);
      audioRef.current = null;
      setPlayingTrackId(null);
      setLoadingTrackId(null);
      return;
    }

    stopAudioElement(audioRef.current);
    audioRef.current = null;
    setPlayingTrackId(null);

    const audio = new Audio(track.url);
    audio.loop = true;
    audioRef.current = audio;

    setLoadingTrackId(track.id);
    audio.onplaying = () => {
      if (audioRef.current !== audio) return;
      setLoadingTrackId(null);
      setPlayingTrackId(track.id);
    };
    audio.onwaiting = () => {
      if (audioRef.current !== audio) return;
      setLoadingTrackId(track.id);
    };
    audio.onended = () => {
      if (audioRef.current !== audio) return;
      setLoadingTrackId(null);
      setPlayingTrackId(null);
    };
    audio.onerror = () => {
      if (audioRef.current !== audio) return;
      setLoadingTrackId(null);
      setPlayingTrackId(null);
      setErrorMessage(`Could not load audio for "${track.title}".`);
    };

    try {
      await audio.play();
      if (audioRef.current === audio && audio.readyState >= 2) {
        setLoadingTrackId(null);
        setPlayingTrackId(track.id);
      }
    } catch {
      if (audioRef.current === audio) {
        setLoadingTrackId(null);
        setPlayingTrackId(null);
        setErrorMessage(`Playback failed for "${track.title}".`);
      }
    }
  };

  const activeTrack = tracks.find((t) => t.id === playingTrackId) || null;
  const visibleTracks =
    selectedCategory === 'all'
      ? tracks
      : tracks.filter((t) => t.category === selectedCategory);

  const categoryStyle = (category: OracleAudioCategory) => {
    switch (category) {
      case 'instruments':
        return {
          icon: Music,
          color: 'bg-pop-lime text-pop-forest border-pop-forest',
        };
      case 'nature':
        return {
          icon: Waves,
          color: 'bg-sky-100 text-sky-800 border-sky-400',
        };
      case 'rhythm':
        return {
          icon: Radio,
          color: 'bg-pop-lavender text-purple-950 border-purple-400',
        };
      default:
        return {
          icon: Wind,
          color: 'bg-pop-yellow text-amber-900 border-amber-400',
        };
    }
  };

  const categories: { id: FilterCategory; label: string }[] = [
    { id: 'all', label: `All (${tracks.length})` },
    { id: 'instruments', label: 'Instruments' },
    { id: 'nature', label: 'Nature' },
    { id: 'rhythm', label: 'Rhythm' },
    { id: 'ambience', label: 'Ambience' },
  ];

  return (
    <section
      id="soundboard"
      className="py-24 px-4 sm:px-8 relative bg-pop-cream text-slate-900 overflow-hidden border-b border-slate-100"
    >
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-mono font-bold tracking-wider uppercase bg-pop-yellow text-slate-900 border border-slate-900/15 shadow-cartoon-sm mb-4">
            <span>🔔 Cloud Audio Library</span>
            <span>•</span>
            <span>Sensory Acoustics</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-sans font-extrabold tracking-tight mb-4 text-slate-900">
            Therapeutic Audio Soundboard
          </h2>
          <p className="text-slate-600 text-base sm:text-lg font-normal leading-relaxed">
            Real acoustic instruments, nature rainscapes, and grounding rhythms streamed directly from our Oracle Cloud audio library.
          </p>
        </div>

        {/* Now Playing / Waveform Display */}
        <div className="max-w-3xl mx-auto h-36 rounded-3xl bg-white border-2 border-slate-900/10 p-6 flex flex-col items-center justify-center relative overflow-hidden mb-8 shadow-cartoon-sm">
          <div className="absolute top-3 left-5 text-xs font-mono font-bold text-slate-500 flex items-center gap-2">
            <Volume2 className="w-3.5 h-3.5 text-pop-forest" />
            <span>
              {activeTrack
                ? `Now Playing: ${activeTrack.title} (${activeTrack.format})`
                : 'Oracle Cloud Audio Stream Player'}
            </span>
          </div>

          {!activeTrack ? (
            <span className="text-xs font-mono font-semibold text-slate-600 text-center">
              {loadingTrackId
                ? 'Buffering audio track...'
                : 'Click any track card below to play or pause live therapeutic audio'}
            </span>
          ) : (
            <div className="flex items-center gap-2 mt-2">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((bar) => (
                <motion.div
                  key={bar}
                  animate={{ height: [10, 44, 16, 38, 12] }}
                  transition={{ duration: 0.9, repeat: Infinity, delay: bar * 0.08 }}
                  className="w-2.5 rounded-full bg-pop-forest"
                />
              ))}
            </div>
          )}
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 rounded-full text-xs font-mono font-bold uppercase tracking-wider transition-all border-2 ${
                selectedCategory === cat.id
                  ? 'bg-pop-lime text-pop-forest border-pop-forest shadow-cartoon-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {errorMessage && (
          <div className="max-w-3xl mx-auto mb-6 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Audio Tracks Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-6xl mx-auto">
          {visibleTracks.map((track) => {
            const style = categoryStyle(track.category);
            const Icon = style.icon;
            const isPlaying = playingTrackId === track.id;
            const isLoading = loadingTrackId === track.id;

            return (
              <button
                type="button"
                key={track.id}
                onClick={() => togglePlayTrack(track)}
                aria-label={`${isPlaying ? 'Pause' : 'Play'} ${track.title}`}
                data-cursor="pointer"
                className={`group p-5 rounded-3xl bg-white border-2 text-left transition-all duration-200 hover:-translate-y-1 shadow-cartoon-sm hover:shadow-cartoon relative overflow-hidden ${
                  isPlaying
                    ? 'border-pop-forest ring-2 ring-pop-lime'
                    : 'border-slate-900/10 hover:border-pop-forest'
                }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div
                    className={`p-3 rounded-2xl ${style.color} border-2 shadow-cartoon-sm group-hover:scale-105 transition-transform`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                      {track.format}
                    </span>
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center border transition-colors ${
                        isPlaying
                          ? 'bg-pop-lime text-pop-forest border-pop-forest'
                          : 'bg-slate-950 text-white border-slate-950'
                      }`}
                    >
                      {isPlaying ? (
                        <Pause className="w-3.5 h-3.5 fill-current" />
                      ) : (
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                      )}
                    </span>
                  </div>
                </div>

                <h3 className="text-sm font-extrabold text-slate-900 font-sans mb-0.5">
                  {track.title}
                </h3>
                <div className="text-[11px] text-pop-forest font-mono font-bold uppercase tracking-wider mb-1.5">
                  {isLoading ? 'Loading audio...' : isPlaying ? 'Playing (Loop)' : track.category}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed font-normal">
                  {track.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
