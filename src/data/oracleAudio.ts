export const ORACLE_AUDIO_BUCKET_URL =
  'https://objectstorage.ap-mumbai-1.oraclecloud.com/n/bmjxfzw7zkxu/b/Mental_health_audio/o';

export function getOracleAudioUrl(objectName: string): string {
  return `${ORACLE_AUDIO_BUCKET_URL}/${encodeURIComponent(objectName)}`;
}

export type OracleAudioCategory = 'instruments' | 'nature' | 'ambience' | 'rhythm';

export interface OracleAudioTrack {
  id: string;
  objectName: string;
  url: string;
  title: string;
  subtitle: string;
  category: OracleAudioCategory;
  format: 'WAV' | 'MP3' | 'FLAC';
}

const RAW_TRACK_DEFS: Array<Omit<OracleAudioTrack, 'url'>> = [
  {
    id: 'tibetan-singing-bowl',
    objectName: 'audio196365__anunquietmind__tibetan_singing_bowl.wav',
    title: 'Tibetan Singing Bowl',
    subtitle: 'Deep harmonic resonance for grounding',
    category: 'instruments',
    format: 'WAV',
  },
  {
    id: 'acoustic-tanpura',
    objectName: 'audio155274__sankalp__acoustic-tanpura-12.wav',
    title: 'Acoustic Tanpura Drone',
    subtitle: 'Traditional meditative overtone drone',
    category: 'instruments',
    format: 'WAV',
  },
  {
    id: 'warm-cello',
    objectName: 'audio195702__flcellogrl__9_cello_g4_ab4.wav',
    title: 'Warm Cello Harmonics',
    subtitle: 'Slow G4–Ab4 bowed string calm',
    category: 'instruments',
    format: 'WAV',
  },
  {
    id: 'kalimba-d3',
    objectName: 'audio812343__kvv_audio__kalimba_sample_note-d3_kvv-audio_free.wav',
    title: 'Wooden Kalimba (D3)',
    subtitle: 'Warm thumb-piano acoustic chime',
    category: 'instruments',
    format: 'WAV',
  },
  {
    id: 'marimba-resonance',
    objectName: 'audio373579__sgossner__marimba-c3-marimba_hit_outrigger_c2_loud_01.wav',
    title: 'Marimba Resonance',
    subtitle: 'Soft wooden mallet tones (C2–C3)',
    category: 'instruments',
    format: 'WAV',
  },
  {
    id: 'ocean-wave-exhale',
    objectName: 'audioOcean_Wave_6s_Exhale_Wash.wav',
    title: 'Ocean Wave 6s Exhale Wash',
    subtitle: '6-second paced exhale surf rhythm',
    category: 'nature',
    format: 'WAV',
  },
  {
    id: 'rain-open-window',
    objectName: 'audio392304__bonnyorbit__rain-recorded-inside-with-open-window.wav',
    title: 'Rain by Open Window',
    subtitle: 'Indoor sanctuary rain ambience',
    category: 'nature',
    format: 'WAV',
  },
  {
    id: 'heavy-city-rain',
    objectName: 'audio171981__conleec__amb_m_city_rain_heavy.wav',
    title: 'Heavy City Rain',
    subtitle: 'Steady downpour masking distractions',
    category: 'nature',
    format: 'WAV',
  },
  {
    id: 'distant-thunder',
    objectName: 'audionri-Thunder.mp3',
    title: 'Distant Thunder',
    subtitle: 'Low rolling storm acoustics',
    category: 'nature',
    format: 'MP3',
  },
  {
    id: 'mountain-wind',
    objectName: 'audio437514__fundamental_harmonics__doi-bo-ambi-02-wind-up-mountain.wav',
    title: 'Mountain Wind',
    subtitle: 'High-altitude breeze ambience',
    category: 'nature',
    format: 'WAV',
  },
  {
    id: 'patio-fountain',
    objectName: 'audio55118__noisecollector__patiofountain.wav',
    title: 'Patio Water Fountain',
    subtitle: 'Gentle trickling garden water',
    category: 'nature',
    format: 'WAV',
  },
  {
    id: 'night-insects-rain',
    objectName: 'audio678349__msx2plus__insects-and-rain-at-night-seamless.flac',
    title: 'Night Rain & Insects',
    subtitle: 'Seamless nocturnal rain & crickets loop',
    category: 'nature',
    format: 'FLAC',
  },
  {
    id: 'night-crickets',
    objectName: 'audio571092__trp__180811-night-insects-crickets-thick-distant-traffic-peterbourough.mp3',
    title: 'Night Crickets Ambience',
    subtitle: 'Warm evening outdoor soundscape',
    category: 'nature',
    format: 'MP3',
  },
  {
    id: 'resting-heart-60bpm',
    objectName: 'audioResting Heart 60 BPM.wav',
    title: 'Resting Heartbeat (60 BPM)',
    subtitle: 'Steady 60 BPM somatic pacing pulse',
    category: 'rhythm',
    format: 'WAV',
  },
  {
    id: 'grandfather-clock',
    objectName: 'audio609763__3bagbrew__german-grandfather-clock-tick-chime-x12.wav',
    title: 'Grandfather Clock Tick & Chime',
    subtitle: 'Grounded analog pendulum rhythm',
    category: 'rhythm',
    format: 'WAV',
  },
  {
    id: 'quiet-library',
    objectName: 'audio620683__xkeril__quiet-library-ambience.wav',
    title: 'Quiet Library Ambience',
    subtitle: 'Calm study room background hush',
    category: 'ambience',
    format: 'WAV',
  },
  {
    id: 'coffee-shop',
    objectName:
      'audio403066__awenaudio__ms-stereo-coffee-shop-6-people-low-chatter-refrigerator-barista-making-milk-shake-customers-entering-3.wav',
    title: 'Cozy Coffee Shop',
    subtitle: 'Soft cafe chatter & ambient warmth',
    category: 'ambience',
    format: 'WAV',
  },
];

export const ORACLE_AUDIO_TRACKS: OracleAudioTrack[] = RAW_TRACK_DEFS.map((track) => ({
  ...track,
  url: getOracleAudioUrl(track.objectName),
}));

const TRACK_BY_ID = new Map(ORACLE_AUDIO_TRACKS.map((t) => [t.id, t]));
const TRACK_BY_OBJECT = new Map(ORACLE_AUDIO_TRACKS.map((t) => [t.objectName, t]));

export function getOracleTrackById(id: string): OracleAudioTrack | undefined {
  return TRACK_BY_ID.get(id);
}

/**
 * Safely stops and detaches an HTMLAudioElement without triggering spurious error events.
 */
export function stopAudioElement(audio: HTMLAudioElement | null | undefined): void {
  if (!audio) return;
  audio.onended = null;
  audio.onerror = null;
  audio.onplaying = null;
  audio.onwaiting = null;
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
}

/**
 * Fetches the live Oracle Cloud bucket object list and merges any newly uploaded
 * playable audio files (.wav, .mp3, .flac, .ogg, .m4a) with our curated catalog.
 */
export async function fetchOracleAudioCatalog(): Promise<OracleAudioTrack[]> {
  try {
    const res = await fetch(ORACLE_AUDIO_BUCKET_URL);
    if (!res.ok) return ORACLE_AUDIO_TRACKS;
    const data = await res.json();
    const objects: Array<{ name: string }> = Array.isArray(data?.objects) ? data.objects : [];

    const audioExtensions = /\.(wav|mp3|flac|ogg|m4a)$/i;
    const merged: OracleAudioTrack[] = [];
    const seen = new Set<string>();

    for (const obj of objects) {
      if (!obj?.name || !audioExtensions.test(obj.name)) continue;
      const existing = TRACK_BY_OBJECT.get(obj.name);
      if (existing) {
        merged.push(existing);
        seen.add(existing.objectName);
        continue;
      }

      const extMatch = obj.name.match(/\.([a-z0-9]+)$/i);
      const format = (extMatch?.[1]?.toUpperCase() as 'WAV' | 'MP3' | 'FLAC') || 'WAV';
      const cleanName = obj.name
        .replace(/^audio\d*__[^_]+__/i, '')
        .replace(/^audio/i, '')
        .replace(/\.[^.]+$/, '')
        .replace(/[_-]+/g, ' ')
        .trim();

      merged.push({
        id: obj.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        objectName: obj.name,
        url: getOracleAudioUrl(obj.name),
        title: cleanName || obj.name,
        subtitle: 'Oracle Cloud Audio Track',
        category: 'ambience',
        format,
      });
      seen.add(obj.name);
    }

    for (const fallback of ORACLE_AUDIO_TRACKS) {
      if (!seen.has(fallback.objectName)) {
        merged.push(fallback);
      }
    }

    return merged.length > 0 ? merged : ORACLE_AUDIO_TRACKS;
  } catch {
    return ORACLE_AUDIO_TRACKS;
  }
}
