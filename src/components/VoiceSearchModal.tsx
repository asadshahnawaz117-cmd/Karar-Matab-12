import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Mic, Square, Loader2 } from 'lucide-react';
import { EASE_PRO, SPRING_BOUNCY } from './MotionPrimitives';
import { ProductItem, SectionPageId, CATALOG_PRODUCTS } from '../data/catalog';
import { stopSpeaking, getSharedAudioContext, unlockSharedAudioContext } from '../lib/speech';
import {
  AssistantLanguage,
  ConversationalTurnResult,
  detectSpokenLanguage,
  DoctorConsultState,
  isHelloGreeting,
  processConversationalTurn,
} from '../lib/voiceAssistantNlu';

interface VoiceSearchModalProps {
  isOpen: boolean;
  isGreetingSpeaking?: boolean;
  onInterruptGreeting?: () => void;
  onClose: () => void;
  onSearchQuerySelect: (query: string) => void;
  onNavigatePage?: (pageId: SectionPageId) => void;
  onSelectProduct?: (product: ProductItem) => void;
  products?: ProductItem[];
}

interface MicDeviceOption {
  deviceId: string;
  label: string;
}

const PREFERRED_MIC_STORAGE_KEY = 'karar_preferred_mic_id';

const INITIAL_CONSULT_STATE: DoctorConsultState = {
  symptomKey: null,
  followUpCount: 0,
  notes: [],
};

function getSupportedRecorderMime(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = res.indexOf(',');
      resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
    };
    reader.onerror = () => reject(new Error('Could not read recorded audio'));
    reader.readAsDataURL(blob);
  });
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForUnmutedTrack(stream: MediaStream, maxWaitMs = 220): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    const live = stream.getAudioTracks().filter((t) => t.readyState === 'live');
    if (live.some((t) => !t.muted)) {
      return true;
    }
    if (live.length === 0) {
      return false;
    }
    await waitMs(45);
  }
  return stream.getAudioTracks().some((t) => t.readyState === 'live' && !t.muted);
}

async function listMicrophoneDevices(): Promise<MicDeviceOption[]> {
  if (!navigator.mediaDevices?.enumerateDevices) return [];
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const audioInputs = devices.filter(
      (d) => d.kind === 'audioinput' && Boolean(d.deviceId)
    );
    return audioInputs.map((d, idx) => ({
      deviceId: d.deviceId,
      label: d.label?.trim() || `Microphone ${idx + 1}`,
    }));
  } catch {
    return [];
  }
}

async function acquireMicrophoneStream(preferredDeviceId?: string): Promise<MediaStream> {
  // 0. Try user-selected computer mic first if saved
  if (preferredDeviceId) {
    try {
      const preferredStream = await navigator.mediaDevices.getUserMedia({
        audio: { deviceId: { exact: preferredDeviceId } },
      });
      const live = preferredStream.getAudioTracks().filter((t) => t.readyState === 'live');
      if (live.length > 0) {
        return preferredStream;
      }
      preferredStream.getTracks().forEach((t) => t.stop());
    } catch (err: any) {
      const name = String(err?.name || '');
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        throw err;
      }
    }
  }

  // 1. Plain { audio: true } works across desktop & mobile drivers without constraint rejections
  let primaryDeviceId = '';
  let hadLiveMutedPrimary = false;

  try {
    const primary = await navigator.mediaDevices.getUserMedia({ audio: true });
    const liveTracks = primary.getAudioTracks().filter((t) => t.readyState === 'live');
    if (liveTracks.length > 0) {
      primaryDeviceId = liveTracks[0].getSettings?.().deviceId || '';
      const unmuted = await waitForUnmutedTrack(primary, 220);
      if (unmuted) {
        return primary;
      }
      hadLiveMutedPrimary = true;
    }
    // Always stop primary before probing other devices so Windows audio drivers never throw NotReadableError
    primary.getTracks().forEach((t) => t.stop());
  } catch (err: any) {
    const name = String(err?.name || '');
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      throw err;
    }
  }

  // 2. Fallback: enumerate every audioinput sequentially (helps when default Windows input is muted/virtual)
  if (navigator.mediaDevices?.enumerateDevices) {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const audioInputs = devices.filter(
      (d) =>
        d.kind === 'audioinput' &&
        Boolean(d.deviceId) &&
        d.deviceId !== primaryDeviceId
    );
    const sorted = [...audioInputs].sort((a, b) => {
      const aMonitor = /(stereo mix|monitor|loopback|what u hear|wave out)/i.test(a.label) ? 1 : 0;
      const bMonitor = /(stereo mix|monitor|loopback|what u hear|wave out)/i.test(b.label) ? 1 : 0;
      return aMonitor - bMonitor;
    });

    for (const dev of sorted) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { deviceId: { exact: dev.deviceId } },
        });
        const live = stream.getAudioTracks().filter((t) => t.readyState === 'live');
        if (live.length > 0 && (await waitForUnmutedTrack(stream, 180))) {
          return stream;
        }
        stream.getTracks().forEach((t) => t.stop());
      } catch {
        // Try next available audio input device
      }
    }
  }

  // 3. If default mic was live (even if driver initially flagged muted), re-open it rather than failing
  if (hadLiveMutedPrimary) {
    return navigator.mediaDevices.getUserMedia({ audio: true });
  }

  // 4. Final attempt to surface accurate browser error
  return navigator.mediaDevices.getUserMedia({ audio: true });
}

export function VoiceSearchModal({
  isOpen,
  isGreetingSpeaking = false,
  onInterruptGreeting,
  onClose,
  onSearchQuerySelect,
  onNavigatePage,
  products = CATALOG_PRODUCTS,
}: VoiceSearchModalProps) {
  const [selectedLang, setSelectedLang] = useState<AssistantLanguage>('roman');
  const [micActive, setMicActive] = useState(false);
  const [recordingAudioMode, setRecordingAudioMode] = useState(false);
  const [transcribingAudio, setTranscribingAudio] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [audioDevices, setAudioDevices] = useState<MicDeviceOption[]>([]);
  const [selectedMicId, setSelectedMicId] = useState<string>(() => {
    try {
      return localStorage.getItem(PREFERRED_MIC_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioNodesRef = useRef<{ source: MediaStreamAudioSourceNode; analyser: AnalyserNode } | null>(null);
  const meterIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const maxRecordTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speechStartWatchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noSpeechFallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoSearchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const geminiTranscribeUnavailableRef = useRef(false);
  const mountedSessionRef = useRef(0);
  const latestTranscriptRef = useRef('');
  const selectedLangRef = useRef(selectedLang);
  const selectedMicIdRef = useRef(selectedMicId);
  const peakRmsRef = useRef(0);
  const vadActiveRef = useRef(false);
  const isGreetingSpeakingRef = useRef(isGreetingSpeaking);
  const greetingCooldownUntilRef = useRef(0);
  const deferredMediaStartRef = useRef(false);
  const triedMediaFallbackRef = useRef(false);

  useEffect(() => {
    selectedLangRef.current = selectedLang;
  }, [selectedLang]);

  useEffect(() => {
    selectedMicIdRef.current = selectedMicId;
  }, [selectedMicId]);

  useEffect(() => {
    const wasSpeaking = isGreetingSpeakingRef.current;
    isGreetingSpeakingRef.current = isGreetingSpeaking;
    if (wasSpeaking && !isGreetingSpeaking) {
      greetingCooldownUntilRef.current = Date.now() + 350;
      if (isOpen && deferredMediaStartRef.current) {
        deferredMediaStartRef.current = false;
        void startMediaRecorderCapture('en-US', mountedSessionRef.current, false);
      }
    }
  }, [isGreetingSpeaking, isOpen]);

  const isEchoOfGreeting = (text: string): boolean => {
    if (!isGreetingSpeakingRef.current && Date.now() > greetingCooldownUntilRef.current) {
      return false;
    }
    const echoWords = new Set([
      'kya', 'kia', 'aap', 'ap', 'ko', 'meri', 'mare', 'koi', 'madad', 'maded',
      'chahiye', 'chaia', 'chahie', 'chahye', 'hello', 'sir', 'i', 'can', 'help', 'you',
      'क्या', 'आपको', 'मेरी', 'कोई', 'मदद', 'चाहिए',
      'کیا', 'آپ', 'کو', 'میری', 'کوئی', 'مدد', 'چاہیے',
    ]);
    const words = text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter(Boolean);
    return words.length > 0 && words.every((w) => echoWords.has(w));
  };

  const stopActiveRecorderSafely = () => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state === 'recording') {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    }
  };

  const stopAudioRecorderHardware = () => {
    if (meterIntervalRef.current) {
      clearInterval(meterIntervalRef.current);
      meterIntervalRef.current = null;
    }
    if (maxRecordTimerRef.current) {
      clearTimeout(maxRecordTimerRef.current);
      maxRecordTimerRef.current = null;
    }
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    } catch {
      // ignore stop errors
    }
    mediaRecorderRef.current = null;

    if (audioNodesRef.current) {
      try {
        audioNodesRef.current.source.disconnect();
        audioNodesRef.current.analyser.disconnect();
      } catch {
        // ignore disconnect errors
      }
      audioNodesRef.current = null;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setRecordingAudioMode(false);
    setMicLevel(0);
  };

  const clearMicAndTimers = () => {
    if (pauseTimerRef.current) {
      clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
    if (speechStartWatchdogRef.current) {
      clearTimeout(speechStartWatchdogRef.current);
      speechStartWatchdogRef.current = null;
    }
    if (noSpeechFallbackTimerRef.current) {
      clearTimeout(noSpeechFallbackTimerRef.current);
      noSpeechFallbackTimerRef.current = null;
    }
    if (autoSearchTimerRef.current) {
      clearTimeout(autoSearchTimerRef.current);
      autoSearchTimerRef.current = null;
    }
    try {
      if (recognitionRef.current) {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
    } catch {
      // ignore stop errors
    }
    stopAudioRecorderHardware();
    setMicActive(false);
  };

  const applyExtractedResult = (result: ConversationalTurnResult) => {
    stopSpeaking();
    clearMicAndTimers();
    if (result.matchedPage && onNavigatePage) {
      onNavigatePage(result.matchedPage.pageId);
      onClose();
      return;
    }
    onSearchQuerySelect(result.finalQuery);
    onClose();
  };

  const handleUserUtterance = (rawText: string, sessionId: number) => {
    if (sessionId !== mountedSessionRef.current) return;
    const clean = rawText.trim();
    if (!clean) return;

    clearMicAndTimers();
    stopSpeaking();
    latestTranscriptRef.current = '';
    setLiveTranscript(clean);
    setStatusNotice(null);

    const detected = detectSpokenLanguage(clean);
    const activeLang = detected || selectedLangRef.current;
    if (detected && detected !== selectedLangRef.current) {
      setSelectedLang(detected);
      selectedLangRef.current = detected;
    }

    const turn = processConversationalTurn(
      clean,
      activeLang,
      INITIAL_CONSULT_STATE,
      products
    );

    if (turn.action === 'open_page' || turn.action === 'prescribe_and_search') {
      applyExtractedResult(turn);
      return;
    }

    if (isHelloGreeting(clean)) {
      setStatusNotice('Bolen — kaun sa oil, dawai ya page nikaalna hai?');
      startListening('en-US', sessionId, true);
      return;
    }

    // Show exact spoken search words immediately on the storefront
    onSearchQuerySelect(clean);
    onClose();
  };

  const startMediaRecorderCapture = async (
    recogLang: string,
    sessionId: number,
    allowSpeechFallback = true
  ) => {
    if (sessionId !== mountedSessionRef.current) return;

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      if (allowSpeechFallback) {
        geminiTranscribeUnavailableRef.current = true;
        startWebSpeechRecognition(recogLang, sessionId);
        return;
      }
      setMicActive(false);
      setRecordingAudioMode(false);
      setStatusNotice('Is browser mein mic support nahi hai.');
      return;
    }

    try {
      const stream = await acquireMicrophoneStream(selectedMicIdRef.current || undefined);

      if (sessionId !== mountedSessionRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      mediaStreamRef.current = stream;
      peakRmsRef.current = 0;
      vadActiveRef.current = false;

      // Refresh available computer microphones now that permission is granted
      void listMicrophoneDevices().then((list) => {
        if (sessionId === mountedSessionRef.current && list.length > 0) {
          setAudioDevices(list);
          const activeId = stream.getAudioTracks()[0]?.getSettings?.().deviceId || '';
          const savedStillPresent = list.some((d) => d.deviceId === selectedMicIdRef.current);
          if (activeId && (!selectedMicIdRef.current || !savedStillPresent)) {
            setSelectedMicId(activeId);
            selectedMicIdRef.current = activeId;
            try {
              localStorage.setItem(PREFERRED_MIC_STORAGE_KEY, activeId);
            } catch {
              // ignore
            }
          }
        }
      });

      const mimeType = getSupportedRecorderMime();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      const chunks: BlobPart[] = [];
      let hasSentData = false;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunks.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        if (hasSentData || sessionId !== mountedSessionRef.current) return;
        hasSentData = true;
        const measuredPeak = peakRmsRef.current;
        const hadVad = vadActiveRef.current;
        stopAudioRecorderHardware();
        setMicActive(false);

        const actualMime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunks, { type: actualMime });
        if (blob.size < 200) {
          setStatusNotice('Awaaz record nahi hui — Speak dabayein.');
          return;
        }

        setTranscribingAudio(true);
        setStatusNotice(null);
        try {
          const base64Audio = await blobToBase64(blob);
          const resp = await fetch('/api/voice-transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64: base64Audio,
              mimeType: actualMime,
              langHint: 'en-US, ur-PK',
            }),
          });
          const data = (await resp.json()) as {
            ok?: boolean;
            configured?: boolean;
            transcript?: string;
            error?: string;
          };

          if (sessionId !== mountedSessionRef.current) return;

          if (resp.ok && data.ok) {
            const spoken = data.transcript?.trim() || '';
            if (spoken) {
              handleUserUtterance(spoken, sessionId);
            } else if (hadVad && measuredPeak < 0.0005) {
              setStatusNotice(
                'Computer mic se awaaz nahi aayi — Speak dabayein ya dusra mic select karein.'
              );
            } else {
              setStatusNotice('Awaaz sunai nahi di — Speak dabayein aur bolein.');
            }
          } else if (data.configured === false) {
            geminiTranscribeUnavailableRef.current = true;
            if (allowSpeechFallback) {
              startWebSpeechRecognition(recogLang, sessionId);
            } else {
              setStatusNotice('Speak dabayein aur dobara bolein.');
            }
          } else if (allowSpeechFallback) {
            startWebSpeechRecognition(recogLang, sessionId);
          } else {
            setStatusNotice('Dobara Speak dabayein.');
          }
        } catch {
          if (sessionId === mountedSessionRef.current) {
            if (allowSpeechFallback) {
              startWebSpeechRecognition(recogLang, sessionId);
            } else {
              setStatusNotice('Dobara Speak dabayein.');
            }
          }
        } finally {
          if (sessionId === mountedSessionRef.current) {
            setTranscribingAudio(false);
          }
        }
      };

      // Adaptive RMS detector tuned for both quiet desktop PC mics and loud mobile mics
      try {
        const ctx = getSharedAudioContext();
        if (ctx) {
          if (ctx.state === 'suspended') {
            await ctx.resume().catch(() => {});
          }
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 512;
          source.connect(analyser);
          audioNodesRef.current = { source, analyser };

          const dataArr = new Uint8Array(analyser.fftSize);
          let minRms = 1;
          let heardVoice = false;
          let sawNonFlatAudio = false;
          let lastVoiceAt = Date.now();
          const startedAt = Date.now();

          meterIntervalRef.current = setInterval(() => {
            if (sessionId !== mountedSessionRef.current) return;
            if (ctx.state !== 'running') {
              void ctx.resume().catch(() => {});
              return;
            }
            analyser.getByteTimeDomainData(dataArr);
            let sumSquares = 0;
            for (let i = 0; i < dataArr.length; i += 1) {
              const norm = (dataArr[i] - 128) / 128;
              sumSquares += norm * norm;
            }
            const rms = Math.sqrt(sumSquares / dataArr.length);
            if (rms > 0.0001) {
              sawNonFlatAudio = true;
              vadActiveRef.current = true;
            }
            if (rms > peakRmsRef.current) {
              peakRmsRef.current = rms;
            }
            setMicLevel(Math.min(1, rms * 28));

            const elapsed = Date.now() - startedAt;
            if (rms > 0 && rms < minRms) {
              minRms = rms;
            }
            if (elapsed < 140) {
              return;
            }
            const noiseFloor = minRms < 1 ? minRms : 0.0012;
            const voiceThreshold = Math.max(0.0018, noiseFloor * 2.3);

            if (rms > voiceThreshold) {
              heardVoice = true;
              lastVoiceAt = Date.now();
            } else if (
              sawNonFlatAudio &&
              heardVoice &&
              elapsed > 380 &&
              Date.now() - lastVoiceAt > 520
            ) {
              stopActiveRecorderSafely();
            } else if (sawNonFlatAudio && !heardVoice && elapsed > 4200) {
              stopActiveRecorderSafely();
            }
          }, 75);
        }
      } catch {
        // Optional meter; max timeout handles stop
      }

      mediaRecorderRef.current = recorder;
      recorder.start(200);
      setRecordingAudioMode(true);
      setMicActive(true);
      setStatusNotice(null);

      maxRecordTimerRef.current = setTimeout(() => {
        stopActiveRecorderSafely();
      }, 6500);
    } catch (err: any) {
      setMicActive(false);
      setRecordingAudioMode(false);
      const errName = String(err?.name || '');
      if (allowSpeechFallback && errName !== 'NotAllowedError' && errName !== 'PermissionDeniedError') {
        startWebSpeechRecognition(recogLang, sessionId, errName);
        return;
      }
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setStatusNotice(
          'Browser mein Mic Allow karein (address bar ke lock/mic icon se) aur Speak dabayein.'
        );
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setStatusNotice(
          'Computer par Mic connect ya ON karein (Windows Settings > Sound/Microphone) phir Speak dabayein.'
        );
      } else if (errName === 'NotReadableError' || errName === 'TrackStartError') {
        setStatusNotice(
          'Computer ka Mic kisi aur app mein chal raha hai — use band karke Speak dabayein.'
        );
      } else {
        setStatusNotice('Mic check karke Speak dabayein.');
      }
    }
  };

  const startWebSpeechRecognition = (
    recogLang: string,
    sessionId: number,
    priorMediaError = '',
    allowMediaFallback = false
  ) => {
    if (sessionId !== mountedSessionRef.current) return;

    const SpeechRecognitionAPI =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      if (allowMediaFallback && !triedMediaFallbackRef.current) {
        triedMediaFallbackRef.current = true;
        if (isGreetingSpeakingRef.current) {
          deferredMediaStartRef.current = true;
        } else {
          void startMediaRecorderCapture(recogLang, sessionId, false);
        }
        return;
      }
      setMicActive(false);
      if (priorMediaError === 'NotAllowedError' || priorMediaError === 'PermissionDeniedError') {
        setStatusNotice('Browser mein Mic Allow karein aur Speak dabayein.');
      } else if (priorMediaError === 'NotFoundError' || priorMediaError === 'DevicesNotFoundError') {
        setStatusNotice('Computer par Mic connect / ON karein aur Speak dabayein.');
      } else {
        setStatusNotice('Speak dabayein.');
      }
      return;
    }

    const triggerMediaFallback = () => {
      if (sessionId !== mountedSessionRef.current) return false;
      if (!allowMediaFallback || triedMediaFallbackRef.current) return false;
      triedMediaFallbackRef.current = true;
      try {
        if (recognitionRef.current) {
          recognitionRef.current.onresult = null;
          recognitionRef.current.onerror = null;
          recognitionRef.current.onend = null;
          recognitionRef.current.stop();
          recognitionRef.current = null;
        }
      } catch {
        // ignore
      }
      setMicActive(false);
      if (isGreetingSpeakingRef.current) {
        deferredMediaStartRef.current = true;
        return true;
      }
      void startMediaRecorderCapture(recogLang, sessionId, false);
      return true;
    };

    try {
      const recognition = new SpeechRecognitionAPI();
      recognition.lang = recogLang === 'en-PK' ? 'en-US' : recogLang;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 3;

      latestTranscriptRef.current = '';
      setLiveTranscript('');

      let recognitionStarted = false;
      speechStartWatchdogRef.current = setTimeout(() => {
        if (!recognitionStarted && sessionId === mountedSessionRef.current) {
          if (!triggerMediaFallback()) {
            try {
              recognition.onresult = null;
              recognition.onerror = null;
              recognition.onend = null;
              recognition.stop();
            } catch {
              // ignore
            }
            setStatusNotice('Computer par Mic check karke Speak dabayein.');
          }
        }
      }, 1500);

      recognition.onstart = () => {
        recognitionStarted = true;
        if (speechStartWatchdogRef.current) {
          clearTimeout(speechStartWatchdogRef.current);
          speechStartWatchdogRef.current = null;
        }
        if (sessionId === mountedSessionRef.current) {
          setMicActive(true);
          setStatusNotice(null);
          // If WebSpeech hears nothing after 3.4s on a desktop PC (wrong default mic), switch to multi-mic MediaRecorder
          if (allowMediaFallback && !triedMediaFallbackRef.current) {
            noSpeechFallbackTimerRef.current = setTimeout(() => {
              if (
                sessionId === mountedSessionRef.current &&
                !latestTranscriptRef.current.trim()
              ) {
                triggerMediaFallback();
              }
            }, 3400);
          }
        }
      };

      recognition.onresult = (event: any) => {
        if (sessionId !== mountedSessionRef.current) return;
        let combined = '';
        let hasFinal = false;
        for (let i = 0; i < event.results.length; i += 1) {
          const res = event.results[i];
          combined += (combined ? ' ' : '') + (res[0]?.transcript || '');
          if (res.isFinal) hasFinal = true;
        }
        const trimmed = combined.trim();
        if (!trimmed || isEchoOfGreeting(trimmed)) return;

        if (noSpeechFallbackTimerRef.current) {
          clearTimeout(noSpeechFallbackTimerRef.current);
          noSpeechFallbackTimerRef.current = null;
        }

        stopSpeaking();
        if (isGreetingSpeakingRef.current) {
          onInterruptGreeting?.();
        }

        latestTranscriptRef.current = trimmed;
        setLiveTranscript(trimmed);

        if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
        const settleDelay = hasFinal ? 160 : 420;
        pauseTimerRef.current = setTimeout(() => {
          handleUserUtterance(latestTranscriptRef.current, sessionId);
        }, settleDelay);
      };

      recognition.onerror = (evt: any) => {
        if (speechStartWatchdogRef.current) {
          clearTimeout(speechStartWatchdogRef.current);
          speechStartWatchdogRef.current = null;
        }
        if (noSpeechFallbackTimerRef.current) {
          clearTimeout(noSpeechFallbackTimerRef.current);
          noSpeechFallbackTimerRef.current = null;
        }
        if (sessionId !== mountedSessionRef.current) return;
        setMicActive(false);

        if (latestTranscriptRef.current.trim()) {
          handleUserUtterance(latestTranscriptRef.current, sessionId);
          return;
        }

        const code = String(evt?.error || '');
        if (code === 'language-not-supported' && recognition.lang !== 'en-US') {
          recognition.onend = null;
          startWebSpeechRecognition('en-US', sessionId, priorMediaError, allowMediaFallback);
          return;
        }
        if (
          (code === 'network' ||
            code === 'service-not-allowed' ||
            code === 'audio-capture' ||
            code === 'no-speech' ||
            code === 'aborted' ||
            code === 'not-allowed') &&
          triggerMediaFallback()
        ) {
          return;
        }
        if (code === 'not-allowed' || code === 'service-not-allowed' || priorMediaError === 'NotAllowedError') {
          setStatusNotice('Browser mein Mic Allow karein aur Speak dabayein.');
        } else if (code === 'audio-capture' || priorMediaError === 'NotFoundError' || priorMediaError === 'DevicesNotFoundError') {
          setStatusNotice('Computer par Mic connect / ON karein aur Speak dabayein.');
        } else if (priorMediaError === 'NotReadableError' || priorMediaError === 'TrackStartError') {
          setStatusNotice('Computer ka Mic kisi aur app mein busy hai — use band karke Speak dabayein.');
        } else {
          setStatusNotice('Speak dabayein aur dobara bolein.');
        }
      };

      recognition.onend = () => {
        if (speechStartWatchdogRef.current) {
          clearTimeout(speechStartWatchdogRef.current);
          speechStartWatchdogRef.current = null;
        }
        if (noSpeechFallbackTimerRef.current) {
          clearTimeout(noSpeechFallbackTimerRef.current);
          noSpeechFallbackTimerRef.current = null;
        }
        if (sessionId !== mountedSessionRef.current) return;
        setMicActive(false);
        if (latestTranscriptRef.current.trim()) {
          handleUserUtterance(latestTranscriptRef.current, sessionId);
          return;
        }
        if (allowMediaFallback && !triedMediaFallbackRef.current) {
          triggerMediaFallback();
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      if (!triggerMediaFallback()) {
        setMicActive(false);
        setStatusNotice('Speak dabayein aur bolein.');
      }
    }
  };

  const startListening = (
    recogLang: string,
    sessionId: number,
    resetFallback = false,
    preferMediaDevice = false
  ) => {
    if (sessionId !== mountedSessionRef.current) return;
    if (resetFallback) {
      triedMediaFallbackRef.current = false;
    }

    clearMicAndTimers();

    const SpeechRecognitionAPI =
      typeof window !== 'undefined' &&
      ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

    // If Web Speech API exists and user didn't explicitly pick a custom PC mic, run instant 1-click recognition first
    if (SpeechRecognitionAPI && !preferMediaDevice) {
      startWebSpeechRecognition(recogLang, sessionId, '', true);
      return;
    }

    // Use MediaRecorder + Gemini audio transcription (for Firefox, explicit PC mic choice, or WebSpeech fallback)
    if (isGreetingSpeakingRef.current && !preferMediaDevice) {
      deferredMediaStartRef.current = true;
      return;
    }

    const canUseMediaRecorder =
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== 'undefined';

    if (canUseMediaRecorder && !geminiTranscribeUnavailableRef.current) {
      triedMediaFallbackRef.current = true;
      void startMediaRecorderCapture(recogLang, sessionId, Boolean(SpeechRecognitionAPI));
      return;
    }

    if (SpeechRecognitionAPI) {
      startWebSpeechRecognition(recogLang, sessionId, '', false);
      return;
    }

    setMicActive(false);
    setStatusNotice('Is browser mein mic support nahi hai.');
  };

  useEffect(() => {
    if (!isOpen) {
      mountedSessionRef.current += 1;
      deferredMediaStartRef.current = false;
      stopSpeaking();
      clearMicAndTimers();
      return;
    }

    const sessionId = ++mountedSessionRef.current;
    deferredMediaStartRef.current = false;
    triedMediaFallbackRef.current = false;
    setSelectedLang('roman');
    selectedLangRef.current = 'roman';
    setLiveTranscript('');
    setStatusNotice(null);
    setTranscribingAudio(false);

    void listMicrophoneDevices().then((list) => {
      if (sessionId === mountedSessionRef.current && list.length > 0) {
        setAudioDevices(list);
      }
    });

    // Start listening immediately on open so desktop Chrome preserves click user activation
    startListening('en-US', sessionId, true, false);

    return () => {
      mountedSessionRef.current += 1;
      deferredMediaStartRef.current = false;
      clearMicAndTimers();
    };
  }, [isOpen]);

  const handleMicAction = () => {
    unlockSharedAudioContext();
    deferredMediaStartRef.current = false;
    if (recordingAudioMode && mediaRecorderRef.current?.state === 'recording') {
      stopActiveRecorderSafely();
      return;
    }
    if (micActive && recognitionRef.current) {
      if (latestTranscriptRef.current.trim()) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
        handleUserUtterance(latestTranscriptRef.current, mountedSessionRef.current);
        return;
      }
      if (isGreetingSpeaking && onInterruptGreeting) {
        onInterruptGreeting();
        return;
      }
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      return;
    }
    stopSpeaking();
    onInterruptGreeting?.();
    setLiveTranscript('');
    setStatusNotice(null);
    startListening('en-US', mountedSessionRef.current, true);
  };

  const handleSelectMicDevice = (deviceId: string) => {
    unlockSharedAudioContext();
    setSelectedMicId(deviceId);
    selectedMicIdRef.current = deviceId;
    try {
      if (deviceId) {
        localStorage.setItem(PREFERRED_MIC_STORAGE_KEY, deviceId);
      } else {
        localStorage.removeItem(PREFERRED_MIC_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
    stopSpeaking();
    onInterruptGreeting?.();
    setStatusNotice(null);
    startListening('en-US', mountedSessionRef.current, true, Boolean(deviceId));
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-md cursor-pointer"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 16 }}
            transition={{ duration: 0.24, ease: EASE_PRO }}
            className="relative w-full max-w-[340px] flex flex-col items-center rounded-3xl bg-gradient-to-b from-[#14261B] via-[#0A1810] to-[#040D07] text-white border-2 border-[#E5C143]/50 shadow-[0_25px_70px_rgba(0,0,0,0.85)] p-6 select-none z-10"
          >
            <motion.button
              type="button"
              whileHover={{ scale: 1.12, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
              transition={SPRING_BOUNCY}
              onClick={onClose}
              aria-label="Close voice search"
              className="anim-button-cycle absolute top-4 right-4 w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </motion.button>

            <div className="relative flex items-center justify-center mt-2 mb-4">
              <motion.div
                animate={{
                  scale: micActive ? [1, 1.32, 1] : [1, 1.1, 1],
                  opacity: micActive ? [0.4, 0.8, 0.4] : [0.2, 0.35, 0.2],
                }}
                transition={{ repeat: Infinity, duration: 1.3, ease: 'easeInOut' }}
                className="absolute w-24 h-24 rounded-full bg-[#E5C143]/25 blur-md pointer-events-none"
              />
              <button
                type="button"
                disabled={transcribingAudio}
                onClick={handleMicAction}
                aria-label={recordingAudioMode || micActive ? 'Stop listening' : 'Start listening'}
                className="relative w-20 h-20 rounded-full bg-gradient-to-br from-[#064E2B] via-[#0D7340] to-[#128C4B] border-2 border-[#E5C143] shadow-[0_0_28px_rgba(229,193,67,0.45)] flex items-center justify-center cursor-pointer hover:scale-105 transition-transform disabled:opacity-60"
              >
                {transcribingAudio ? (
                  <Loader2 className="w-8 h-8 text-[#F5CE3A] animate-spin" />
                ) : recordingAudioMode || micActive ? (
                  <Square className="w-6 h-6 text-[#F5CE3A] fill-[#F5CE3A] animate-pulse" />
                ) : (
                  <Mic className="w-8 h-8 text-[#E5C143]" />
                )}
              </button>
            </div>

            <div className="flex items-center justify-center gap-1.5 h-5 mb-3">
              {[...Array(8)].map((_, i) => (
                <motion.div
                  key={i}
                  animate={{
                    height: recordingAudioMode
                      ? Math.max(4, Math.min(20, 4 + micLevel * (10 + (i % 4) * 3)))
                      : micActive || isGreetingSpeaking
                      ? [4, 16 + (i % 3) * 4, 5]
                      : [4, 6, 4],
                  }}
                  transition={
                    recordingAudioMode
                      ? { duration: 0.08 }
                      : {
                          repeat: Infinity,
                          duration: 0.4 + (i % 3) * 0.12,
                          ease: 'easeInOut',
                        }
                  }
                  className="w-1.5 rounded-full bg-gradient-to-t from-[#E5C143] to-emerald-300"
                />
              ))}
            </div>

            <div className="text-sm font-bold text-[#F5CE3A] text-center min-h-[20px]">
              {isGreetingSpeaking
                ? 'Kya aap ko meri koi madad chahiye?'
                : transcribingAudio
                ? 'Samne nikaal raha hoon...'
                : recordingAudioMode || micActive
                ? 'Sun raha hoon — bolein...'
                : 'Bolen'}
            </div>

            {liveTranscript && (
              <div className="mt-2 px-3 py-1.5 rounded-xl bg-[#E5C143]/20 border border-[#E5C143]/40 text-xs font-semibold text-white text-center max-w-full truncate">
                {liveTranscript}
              </div>
            )}

            {statusNotice && (
              <p className="mt-2.5 text-xs text-amber-200 text-center leading-snug">
                {statusNotice}
              </p>
            )}

            {audioDevices.length > 1 && (
              <div className="mt-3 w-full">
                <select
                  aria-label="Select computer microphone"
                  value={selectedMicId}
                  onChange={(e) => handleSelectMicDevice(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-black/45 border border-[#E5C143]/35 text-[11px] text-emerald-100 focus:outline-none focus:border-[#E5C143] truncate cursor-pointer"
                >
                  {audioDevices.map((dev) => (
                    <option key={dev.deviceId} value={dev.deviceId} className="bg-[#0A1810] text-white">
                      {dev.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={handleMicAction}
              disabled={transcribingAudio}
              className="anim-button-cycle mt-5 w-full py-3 rounded-full border-2 text-sm font-extrabold cursor-pointer inline-flex items-center justify-center gap-2 shadow-lg disabled:opacity-60"
            >
              {transcribingAudio ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Wait...</span>
                </>
              ) : recordingAudioMode || micActive ? (
                <>
                  <Square className="w-4 h-4 fill-current" />
                  <span>Stop &amp; Show</span>
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4" />
                  <span>Speak</span>
                </>
              )}
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
