import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { X, Volume2, Play, Pause, Music, Waves, Wind, Radio, Repeat } from 'lucide-react';
import {
  ORACLE_AUDIO_TRACKS,
  OracleAudioTrack,
  fetchOracleAudioCatalog,
  stopAudioElement,
} from '../data/oracleAudio';

interface SoundscapesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SoundscapesModal: React.FC<SoundscapesModalProps> = ({ isOpen, onClose }) => {
  const [tracks, setTracks] = useState<OracleAudioTrack[]>(ORACLE_AUDIO_TRACKS);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [loopEnabled, setLoopEnabled] = useState(true);
  const [volume, setVolume] = useState(80);
  const [errorText, setErrorText] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      stopAudioElement(audioRef.current);
      audioRef.current = null;
      setPlayingId(null);
      setLoadingId(null);
      return;
    }

    let cancelled = false;
    fetchOracleAudioCatalog().then((catalog) => {
      if (!cancelled) {
        setTracks(catalog);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume / 100;
      audioRef.current.loop = loopEnabled;
    }
  }, [volume, loopEnabled]);

  useEffect(() => {
    return () => {
      stopAudioElement(audioRef.current);
      audioRef.current = null;
    };
  }, []);

  if (!isOpen) return null;

  const toggleTrack = async (track: OracleAudioTrack) => {
    setErrorText(null);

    if ((playingId === track.id || loadingId === track.id) && audioRef.current) {
      stopAudioElement(audioRef.current);
      audioRef.current = null;
      setPlayingId(null);
      setLoadingId(null);
      return;
    }

    stopAudioElement(audioRef.current);
    audioRef.current = null;
    setPlayingId(null);

    const audio = new Audio(track.url);
    audio.volume = volume / 100;
    audio.loop = loopEnabled;
    audioRef.current = audio;

    setLoadingId(track.id);
    audio.onplaying = () => {
      if (audioRef.current !== audio) return;
      setLoadingId(null);
      setPlayingId(track.id);
    };
    audio.onwaiting = () => {
      if (audioRef.current !== audio) return;
      setLoadingId(track.id);
    };
    audio.onended = () => {
      if (audioRef.current !== audio) return;
      if (!audio.loop) {
        setLoadingId(null);
        setPlayingId(null);
      }
    };
    audio.onerror = () => {
      if (audioRef.current !== audio) return;
      setLoadingId(null);
      setPlayingId(null);
      setErrorText(`Unable to play "${track.title}" right now.`);
    };

    try {
      await audio.play();
      if (audioRef.current === audio && audio.readyState >= 2) {
        setLoadingId(null);
        setPlayingId(track.id);
      }
    } catch {
      if (audioRef.current === audio) {
        setLoadingId(null);
        setPlayingId(null);
        setErrorText(`Unable to stream "${track.title}". Please try another track.`);
      }
    }
  };

  const getIconForCategory = (category: OracleAudioTrack['category']) => {
    switch (category) {
      case 'instruments':
        return Music;
      case 'nature':
        return Waves;
      case 'rhythm':
        return Radio;
      default:
        return Wind;
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 20 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="soundscapes-modal-heading"
        className="max-w-lg w-full rounded-3xl bg-white p-5 sm:p-7 border-2 border-slate-900/15 shadow-cartoon relative max-h-[90dvh] flex flex-col text-slate-900"
      >
        <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-pop-lime text-pop-forest border border-pop-forest/30">
              <Volume2 className="w-5 h-5" />
            </div>
            <div>
              <h3 id="soundscapes-modal-heading" className="text-lg font-bold font-sans text-slate-900">
                Sensory Soundscapes
              </h3>
              <p className="text-xs text-slate-600">
                {tracks.length} cloud audio tracks from Oracle Object Storage
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            data-cursor="pointer"
            aria-label="Close sensory soundscapes modal"
            className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors min-w-[36px] min-h-[36px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Playback Controls */}
        <div className="flex items-center justify-between gap-3 mb-4 px-1">
          <div className="flex items-center gap-2.5 flex-1">
            <Volume2 className="w-4 h-4 text-pop-forest flex-shrink-0" />
            <input
              type="range"
              min="0"
              max="100"
              value={volume}
              aria-label="Soundscape master volume"
              onChange={(e) => setVolume(parseInt(e.target.value, 10))}
              className="w-full accent-emerald-700 cursor-pointer h-1.5 bg-slate-200 rounded-lg"
            />
            <span className="text-[11px] font-mono font-bold text-slate-700 w-9 text-right">{volume}%</span>
          </div>

          <button
            type="button"
            onClick={() => setLoopEnabled((prev) => !prev)}
            className={`px-3 py-1.5 rounded-full text-[11px] font-mono font-bold flex items-center gap-1.5 border transition-colors ${
              loopEnabled
                ? 'bg-pop-lime text-pop-forest border-pop-forest'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}
          >
            <Repeat className="w-3 h-3" />
            <span>{loopEnabled ? 'Loop On' : 'Loop Off'}</span>
          </button>
        </div>

        {errorText && (
          <div className="mb-3 px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {errorText}
          </div>
        )}

        <div className="space-y-2.5 mb-4 overflow-y-auto pr-1 flex-1">
          {tracks.map((t) => {
            const Icon = getIconForCategory(t.category);
            const isPlaying = playingId === t.id;
            const isLoading = loadingId === t.id;
            return (
              <div
                key={t.id}
                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-all ${
                  isPlaying
                    ? 'bg-pop-lime/30 border-pop-forest'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-xl bg-pop-lime/60 text-pop-forest border border-pop-forest/20 flex-shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">{t.title}</div>
                    <div className="text-[11px] text-slate-600 font-mono truncate">
                      {t.subtitle} • {t.format}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => toggleTrack(t)}
                  data-cursor="pointer"
                  aria-label={`${isPlaying ? 'Pause' : 'Play'} audio track: ${t.title}`}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm flex-shrink-0 border ${
                    isPlaying
                      ? 'bg-pop-lime text-pop-forest border-pop-forest'
                      : 'bg-slate-950 hover:bg-slate-800 text-white border-slate-950'
                  }`}
                >
                  {isPlaying ? (
                    <Pause className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  )}
                  <span>{isLoading ? 'Loading...' : isPlaying ? 'Pause' : 'Play'}</span>
                </button>
              </div>
            );
          })}
        </div>

        <div className="text-center text-[11px] text-slate-500 font-mono pt-1">
          Streamed directly from instilll Oracle Cloud Audio Bucket
        </div>
      </motion.div>
    </div>
  );
};
