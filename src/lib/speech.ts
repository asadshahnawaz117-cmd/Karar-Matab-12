let activeSpeechRunId = 0;
let activeFallbackTimer: ReturnType<typeof setTimeout> | null = null;
let sharedAudioCtx: AudioContext | null = null;
let activeBufferSource: AudioBufferSourceNode | null = null;
let activeHtmlAudio: HTMLAudioElement | null = null;

const ttsBase64Cache = new Map<string, string>();
const HELP_PROMPT_TTS = 'کیا آپ کو میری کوئی مدد چاہیے؟';
const HELP_PROMPT_ROMAN = 'Kya aap ko meri koi madad chahiye?';
const SIGN_IN_GUIDE_TTS =
  'آپ نے پہلے باکس میں اپنا نام لکھنا ہے، دوسرے باکس میں ای میل، پھر سائن ان کے بٹن پر کلک کر دو، سائن ان ہو جائے گی۔';
const SIGN_IN_GUIDE_ROMAN =
  'Aap ne pehle box mein apna naam likhna hai, doosre box mein email, phir Sign In ke button par click kar do, sign in ho jaye gi.';

let lastSignInGuideAt = 0;

export function getSharedAudioContext(): AudioContext | null {
  try {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export function unlockSharedAudioContext(): void {
  const ctx = getSharedAudioContext();
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
}

export function primeSpeechOnUserClick(): void {
  unlockSharedAudioContext();
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    }
  } catch {
    // ignore
  }
}

function stopActiveAudioPlayback(): void {
  if (activeBufferSource) {
    try {
      activeBufferSource.onended = null;
      activeBufferSource.stop();
      activeBufferSource.disconnect();
    } catch {
      // ignore
    }
    activeBufferSource = null;
  }
  if (activeHtmlAudio) {
    try {
      activeHtmlAudio.onended = null;
      activeHtmlAudio.onerror = null;
      activeHtmlAudio.pause();
      activeHtmlAudio.src = '';
    } catch {
      // ignore
    }
    activeHtmlAudio = null;
  }
}

function base64ToArrayBuffer(b64: string): ArrayBuffer {
  const binary = atob(b64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function fetchTtsBase64(text: string): Promise<string | null> {
  const existing = ttsBase64Cache.get(text);
  if (existing) return existing;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const resp = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      ok?: boolean;
      audioBase64?: string;
    };
    if (data.ok && data.audioBase64) {
      ttsBase64Cache.set(text, data.audioBase64);
      return data.audioBase64;
    }
  } catch {
    // Fall back to browser speech synthesis
  }
  return null;
}

export function prewarmHelpPromptAudio(): void {
  if (typeof window === 'undefined' || ttsBase64Cache.has(HELP_PROMPT_TTS)) return;
  void fetchTtsBase64(HELP_PROMPT_TTS);
}

export function prewarmSignInGuideAudio(): void {
  if (typeof window === 'undefined' || ttsBase64Cache.has(SIGN_IN_GUIDE_TTS)) return;
  void fetchTtsBase64(SIGN_IN_GUIDE_TTS);
}

/**
 * Plays a crisp, futuristic soft chime via Web Audio API when switching pages,
 * matching the video transition audio cue with zero external file dependencies.
 */
export function playTransitionChime(): void {
  try {
    const ctx = getSharedAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;

    const notes = [
      { freq: 659.25, start: 0, dur: 0.34, gain: 0.085 }, // E5
      { freq: 987.77, start: 0.055, dur: 0.44, gain: 0.07 }, // B5
      { freq: 1318.51, start: 0.11, dur: 0.52, gain: 0.032 }, // E6 harmonic shimmer
    ];

    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, now + n.start);
      osc.frequency.exponentialRampToValueAtTime(n.freq * 1.004, now + n.start + n.dur);

      gain.gain.setValueAtTime(0.0001, now + n.start);
      gain.gain.exponentialRampToValueAtTime(n.gain, now + n.start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.start);
      osc.stop(now + n.start + n.dur + 0.03);
    }
  } catch {
    // Ignore audio context restrictions
  }
}

function pickBestVoice(langCode: string): SpeechSynthesisVoice | null {
  try {
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;
    const normalized = langCode.toLowerCase();
    const prefix = normalized.split('-')[0];

    const localExact = voices.find(
      (v) => v.localService && v.lang.toLowerCase() === normalized
    );
    if (localExact) return localExact;

    const exact = voices.find((v) => v.lang.toLowerCase() === normalized);
    if (exact) return exact;

    const localPrefix = voices.find(
      (v) => v.localService && v.lang.toLowerCase().startsWith(prefix)
    );
    if (localPrefix) return localPrefix;

    const samePrefix = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
    if (samePrefix) return samePrefix;

    if (prefix === 'ur' || prefix === 'pa') {
      const southAsianVoice = voices.find((v) =>
        ['en-in', 'en-pk', 'hi', 'ur', 'pa'].some((code) =>
          v.lang.toLowerCase().startsWith(code)
        )
      );
      if (southAsianVoice) return southAsianVoice;
    }

    return null;
  } catch {
    return null;
  }
}

export function speakPhrase(text: string, onComplete?: () => void, lang = 'en-US') {
  const runId = ++activeSpeechRunId;
  stopActiveAudioPlayback();

  if (activeFallbackTimer) {
    clearTimeout(activeFallbackTimer);
    activeFallbackTimer = null;
  }

  let watchdogInterval: ReturnType<typeof setInterval> | null = null;

  const finish = () => {
    if (watchdogInterval) {
      clearInterval(watchdogInterval);
      watchdogInterval = null;
    }
    if (runId !== activeSpeechRunId) return;
    if (activeFallbackTimer) {
      clearTimeout(activeFallbackTimer);
      activeFallbackTimer = null;
    }
    onComplete?.();
  };

  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      const matchedVoice = pickBestVoice(lang);
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }
      utterance.rate = 1.04;
      utterance.pitch = 1.02;
      utterance.volume = 1.0;

      if (onComplete) {
        utterance.onend = finish;
        utterance.onerror = finish;
        const estimatedMs = Math.max(1800, Math.min(6000, text.length * 65));
        activeFallbackTimer = setTimeout(finish, estimatedMs);

        const startedAt = Date.now();
        let sawSpeaking = false;
        watchdogInterval = setInterval(() => {
          if (runId !== activeSpeechRunId) {
            if (watchdogInterval) {
              clearInterval(watchdogInterval);
              watchdogInterval = null;
            }
            return;
          }
          const synth = window.speechSynthesis;
          const elapsed = Date.now() - startedAt;
          if (synth.speaking) {
            sawSpeaking = true;
          } else if (sawSpeaking && !synth.pending) {
            finish();
          } else if (!sawSpeaking && !synth.pending && elapsed > 550) {
            finish();
          } else if (!sawSpeaking && synth.pending && elapsed > 1100) {
            try {
              synth.cancel();
            } catch {
              // ignore
            }
            finish();
          }
        }, 200);
      }

      window.speechSynthesis.speak(utterance);
      return;
    }
  } catch {
    // Ignore browser speech synthesis restrictions
  }

  if (onComplete) {
    activeFallbackTimer = setTimeout(finish, 300);
  }
}

async function playServerOrFallbackSpeech(
  ttsText: string,
  fallbackRomanText: string,
  onComplete?: () => void
): Promise<void> {
  const runId = ++activeSpeechRunId;
  stopActiveAudioPlayback();

  if (activeFallbackTimer) {
    clearTimeout(activeFallbackTimer);
    activeFallbackTimer = null;
  }
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore
  }

  const finish = () => {
    if (runId !== activeSpeechRunId) return;
    if (activeFallbackTimer) {
      clearTimeout(activeFallbackTimer);
      activeFallbackTimer = null;
    }
    onComplete?.();
  };

  try {
    const audioBase64 = await fetchTtsBase64(ttsText);
    if (runId !== activeSpeechRunId) return;

    if (audioBase64) {
      // Try shared AudioContext first (stays unlocked across async popups like Google Sign-In)
      const ctx = getSharedAudioContext();
      if (ctx) {
        try {
          if (ctx.state === 'suspended') {
            await ctx.resume().catch(() => {});
          }
          if (runId !== activeSpeechRunId) return;
          if (ctx.state === 'running') {
            const decoded = await ctx.decodeAudioData(base64ToArrayBuffer(audioBase64));
            if (runId !== activeSpeechRunId) return;
            const src = ctx.createBufferSource();
            src.buffer = decoded;
            src.connect(ctx.destination);
            activeBufferSource = src;
            src.onended = () => {
              if (activeBufferSource === src) activeBufferSource = null;
              finish();
            };
            const safetyMs = Math.max(1200, Math.round(decoded.duration * 1000) + 250);
            activeFallbackTimer = setTimeout(finish, safetyMs);
            src.start(0);
            return;
          }
        } catch {
          // Fall through to HTMLAudioElement
        }
      }

      // Fallback to HTMLAudioElement
      try {
        const audio = new Audio(`data:audio/wav;base64,${audioBase64}`);
        activeHtmlAudio = audio;
        audio.onended = () => {
          if (activeHtmlAudio === audio) activeHtmlAudio = null;
          finish();
        };
        audio.onerror = () => {
          if (activeHtmlAudio === audio) activeHtmlAudio = null;
          if (runId === activeSpeechRunId) {
            speakPhrase(fallbackRomanText, onComplete, 'en-IN');
          }
        };
        activeFallbackTimer = setTimeout(finish, 4500);
        await audio.play();
        return;
      } catch {
        if (runId !== activeSpeechRunId) return;
      }
    }

    if (runId === activeSpeechRunId) {
      speakPhrase(fallbackRomanText, onComplete, 'en-IN');
    }
  } catch {
    if (runId === activeSpeechRunId) {
      speakPhrase(fallbackRomanText, onComplete, 'en-IN');
    }
  }
}

export function speakHelpPrompt(onComplete?: () => void) {
  void playServerOrFallbackSpeech(HELP_PROMPT_TTS, HELP_PROMPT_ROMAN, onComplete);
}

export function speakSignInGreeting(userName: string) {
  const safeName = userName.trim() || 'Guest';
  const ttsText = `آپ کی یہ ویب سائٹ ${safeName} کے نام سے سائن ان ہوئی ہے۔`;
  const romanText = `Aap ki yeh website ${safeName} ke naam se sign in hui hai.`;
  void playServerOrFallbackSpeech(ttsText, romanText);
}

export function speakPageOpening(pageName: string) {
  const safeName = pageName.trim() || 'Karar Matab';
  speakPhrase(`Opening ${safeName}, Sir`, undefined, 'en-US');
}

export function speakSignInGuide(force = false) {
  const now = Date.now();
  if (!force && now - lastSignInGuideAt < 5000) {
    return;
  }
  lastSignInGuideAt = now;
  void playServerOrFallbackSpeech(SIGN_IN_GUIDE_TTS, SIGN_IN_GUIDE_ROMAN);
}

export function stopSpeaking() {
  activeSpeechRunId += 1;
  stopActiveAudioPlayback();
  if (activeFallbackTimer) {
    clearTimeout(activeFallbackTimer);
    activeFallbackTimer = null;
  }
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // Ignore
  }
}
