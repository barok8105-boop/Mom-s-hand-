import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Globe,
  HelpCircle,
  Loader2,
  Mic,
  MicOff,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { LanguageCode, LanguageConfig, Recipe, ServiceStatus } from '../types';
import { LANGUAGES } from '../i18n/languages';
import { countryCodeToFlag } from '../lib/flags';

interface AICookingCompanionProps {
  recipe: Recipe;
  language: LanguageConfig;
  serviceStatus: ServiceStatus | null;
  challengeMode?: boolean;
  onChangeLanguage: (code: LanguageCode) => void;
  onClose: () => void;
  onComplete: (recipe: Recipe) => void;
}

interface CompanionTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  tip?: string;
  safetyReminder?: string;
  substitutionNote?: string;
  voiceSource?: string;
}

// BCP-47 speech/TTS locale codes for popular world languages
const SPEECH_LOCALES: Record<string, string> = {
  en: 'en-US',
  am: 'am-ET',
  ar: 'ar-SA',
  fr: 'fr-FR',
  es: 'es-ES',
  pt: 'pt-BR',
  de: 'de-DE',
  it: 'it-IT',
  zh: 'zh-CN',
  ja: 'ja-JP',
  ko: 'ko-KR',
  hi: 'hi-IN',
  sw: 'sw-KE',
  tr: 'tr-TR',
  ru: 'ru-RU',
  he: 'he-IL',
  fa: 'fa-IR',
  vi: 'vi-VN',
  th: 'th-TH',
  id: 'id-ID',
};

type BrowserSpeechRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function getSpeechRecognitionCtor(): (new () => BrowserSpeechRecognition) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export const AICookingCompanion: React.FC<AICookingCompanionProps> = ({
  recipe,
  language,
  serviceStatus,
  challengeMode = false,
  onChangeLanguage,
  onClose,
  onComplete,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [servings, setServings] = useState(recipe.servings);
  const [showIngredients, setShowIngredients] = useState(false);

  // Timer state
  const [secondsLeft, setSecondsLeft] = useState<number | null>(
    recipe.instructions[0]?.timerMinutes ? recipe.instructions[0].timerMinutes * 60 : null
  );
  const [timerRunning, setTimerRunning] = useState(false);

  // Companion chat / coaching state
  const [turns, setTurns] = useState<CompanionTurn[]>([]);
  const [question, setQuestion] = useState('');
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [translatedStepText, setTranslatedStepText] = useState<string | null>(null);

  // Voice output state (Gemini neural TTS primary, browser SpeechSynthesis fallback)
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [voiceState, setVoiceState] = useState<'idle' | 'loading' | 'playing' | 'paused'>('idle');
  const [voiceBadge, setVoiceBadge] = useState<string>('');
  const [voiceWarning, setVoiceWarning] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastSpokenRef = useRef<string>('');

  // Voice input (speech recognition) state
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const [listening, setListening] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const speechRecSupported = Boolean(getSpeechRecognitionCtor());
  const browserTtsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const steps = recipe.instructions;
  const currentStep = steps[stepIndex];
  const scale = servings / recipe.servings;
  const progress = Math.round(((stepIndex + 1) / Math.max(1, steps.length)) * 100);
  const locale = SPEECH_LOCALES[language.code] ?? 'en-US';

  const scaledIngredientsText = useMemo(
    () =>
      recipe.ingredients
        .map((item) => {
          const qty = Math.round(item.amount * scale * 100) / 100;
          return `- ${qty} ${item.unit} ${item.name}${item.notes ? ` (${item.notes})` : ''}`;
        })
        .join('\n'),
    [recipe.ingredients, scale]
  );

  // Stop all audio & mic on unmount
  useEffect(() => {
    return () => {
      stopAllVoice();
      recognitionRef.current?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Scroll latest coach turn into view
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns, loadingAI]);

  // Reset step timer when changing steps
  useEffect(() => {
    setTimerRunning(false);
    setSecondsLeft(currentStep?.timerMinutes ? currentStep.timerMinutes * 60 : null);
    setTranslatedStepText(null);
  }, [stepIndex, currentStep?.timerMinutes]);

  // Countdown timer with completion chime
  useEffect(() => {
    if (!timerRunning || secondsLeft === null) return;
    if (secondsLeft <= 0) {
      setTimerRunning(false);
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = 698;
          osc.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.4);
        }
      } catch {
        // Ignore browser autoplay restrictions
      }
      return;
    }
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, secondsLeft]);

  const stopAllVoice = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setVoiceState('idle');
  };

  const speakWithBrowserFallback = (text: string) => {
    if (!browserTtsSupported) {
      setVoiceState('idle');
      setVoiceWarning('Voice playback is not supported in this browser.');
      return;
    }
    window.speechSynthesis.cancel();
    const voices = window.speechSynthesis.getVoices();
    const prefix = locale.toLowerCase().split('-')[0];
    const match =
      voices.find((v) => v.lang.toLowerCase() === locale.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(prefix));

    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.96;
    if (match) {
      utter.voice = match;
      utter.lang = match.lang;
      setVoiceBadge(`Browser Voice (${match.lang})`);
      setVoiceWarning(null);
    } else {
      utter.lang = locale;
      setVoiceBadge(`Browser Voice (fallback)`);
      if (voices.length > 0) {
        setVoiceWarning(
          `No native ${language.name} voice is installed on this browser. Configure GEMINI_API_KEY for neural ${language.name} voice playback.`
        );
      }
    }
    utter.onend = () => setVoiceState('idle');
    utter.onerror = () => setVoiceState('idle');
    setVoiceState('playing');
    window.speechSynthesis.speak(utter);
  };

  const speakText = async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    stopAllVoice();
    lastSpokenRef.current = clean;
    setVoiceWarning(null);

    if (serviceStatus?.aiConfigured || serviceStatus?.ttsConfigured) {
      setVoiceState('loading');
      setVoiceBadge('Generating AI Voice...');
      try {
        const res = await fetch('/api/ai/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: clean,
            langCode: locale,
            voice: 'Kore',
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            audioBase64?: string;
            mimeType?: string;
            provider?: string;
          };
          if (data.audioBase64) {
            const audio = new Audio(
              `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`
            );
            audioRef.current = audio;
            audio.onended = () => setVoiceState('idle');
            audio.onerror = () => {
              setVoiceWarning('AI audio could not play. Switched to browser voice.');
              speakWithBrowserFallback(clean);
            };
            setVoiceBadge(data.provider || 'Gemini Neural Voice');
            setVoiceState('playing');
            await audio.play();
            return;
          }
        }
      } catch {
        // Fall through cleanly to browser TTS
      }
      setVoiceWarning('Neural AI voice unavailable right now — using browser voice fallback.');
    }

    speakWithBrowserFallback(clean);
  };

  const togglePauseResume = () => {
    if (audioRef.current) {
      if (voiceState === 'paused') {
        audioRef.current.play().catch(() => {});
        setVoiceState('playing');
      } else if (voiceState === 'playing') {
        audioRef.current.pause();
        setVoiceState('paused');
      }
      return;
    }
    if (browserTtsSupported) {
      if (voiceState === 'paused') {
        window.speechSynthesis.resume();
        setVoiceState('playing');
      } else if (voiceState === 'playing') {
        window.speechSynthesis.pause();
        setVoiceState('paused');
      }
    }
  };

  const callCompanion = async (
    action: 'guide' | 'explain' | 'ask' | 'substitute' | 'translate_step',
    userQuestion?: string,
    targetStepIdx: number = stepIndex,
    overrideLang: LanguageConfig = language
  ) => {
    const stepObj = steps[targetStepIdx];
    if (!stepObj) return;

    if (userQuestion) {
      setTurns((prev) => [
        ...prev,
        { id: `u-${Date.now()}`, role: 'user', text: userQuestion },
      ]);
    }

    if (!serviceStatus?.aiConfigured) {
      setAiError(
        'Live AI coaching requires GEMINI_API_KEY configured on the server. Step-by-step instructions, cooking timer, and browser voice controls still work below.'
      );
      if (autoSpeak && (action === 'guide' || action === 'translate_step')) {
        speakText(stepObj.instruction);
      }
      return;
    }

    setLoadingAI(true);
    setAiError(null);

    try {
      const res = await fetch('/api/ai/companion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          language: overrideLang.aiName,
          question: userQuestion || '',
          recipeTitle: recipe.title,
          countryName: recipe.countryName,
          servings,
          stepIndex: targetStepIdx,
          totalSteps: steps.length,
          currentStep: stepObj.instruction,
          ingredientsList: scaledIngredientsText,
          culturalHistory: recipe.culturalHistory,
          foodSafety: stepObj.safetyNote || recipe.foodSafety,
          history: turns.slice(-6).map((t) => ({ role: t.role, text: t.text })),
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        spokenText?: string;
        tip?: string;
        safetyReminder?: string;
        substitutionNote?: string;
        message?: string;
      };
      if (!res.ok) {
        setAiError(data.message || 'AI Cooking Companion could not respond right now.');
        return;
      }

      const replyText = data.reply || stepObj.instruction;
      if (action === 'translate_step') {
        setTranslatedStepText(replyText);
      }
      setTurns((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: replyText,
          tip: data.tip,
          safetyReminder: data.safetyReminder,
          substitutionNote: data.substitutionNote,
        },
      ]);

      if (autoSpeak) {
        speakText(data.spokenText || replyText);
      }
    } catch {
      setAiError('Network error contacting the AI Cooking Companion. Please try again.');
    } finally {
      setLoadingAI(false);
    }
  };

  // Initial welcome / Step 1 coaching on mount when AI is available
  useEffect(() => {
    if (serviceStatus?.aiConfigured) {
      callCompanion('guide', undefined, 0, language);
    } else if (autoSpeak && currentStep?.instruction) {
      speakWithBrowserFallback(currentStep.instruction);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLanguageChange = (nextCode: LanguageCode) => {
    stopAllVoice();
    onChangeLanguage(nextCode);
    const nextCfg = LANGUAGES.find((l) => l.code === nextCode) ?? language;
    if (serviceStatus?.aiConfigured) {
      callCompanion('translate_step', undefined, stepIndex, nextCfg);
    } else {
      setVoiceWarning(
        `Switched to ${nextCfg.name}. Live AI translation of recipe instructions requires GEMINI_API_KEY on the server.`
      );
    }
  };

  const goToStep = (nextIdx: number) => {
    const safe = Math.max(0, Math.min(steps.length - 1, nextIdx));
    setStepIndex(safe);
    setAiError(null);
    if (serviceStatus?.aiConfigured) {
      callCompanion('guide', undefined, safe, language);
    } else if (autoSpeak && steps[safe]?.instruction) {
      speakText(`Step ${safe + 1}. ${steps[safe].instruction}`);
    }
  };

  const handleRepeat = () => {
    const toRead =
      lastSpokenRef.current ||
      translatedStepText ||
      `Step ${stepIndex + 1}. ${currentStep?.instruction || ''}`;
    speakText(toRead);
  };

  const handleVoiceInput = () => {
    setMicError(null);
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setMicError(
        'Voice input (SpeechRecognition) is not supported in this browser. Try Chrome, Edge, or Safari, or type your question below.'
      );
      return;
    }

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    stopAllVoice();
    const rec = new Ctor();
    rec.lang = locale;
    rec.continuous = false;
    rec.interimResults = true;
    setLiveTranscript('');

    rec.onresult = (ev) => {
      let transcript = '';
      let isFinal = false;
      for (let i = 0; i < ev.results.length; i++) {
        transcript += ev.results[i][0].transcript;
        if (ev.results[i].isFinal) isFinal = true;
      }
      setLiveTranscript(transcript);
      if (isFinal && transcript.trim()) {
        const clean = transcript.trim();
        const lower = clean.toLowerCase();
        setLiveTranscript('');
        setListening(false);

        // Support hands-free navigation voice commands
        if (lower === 'next' || lower === 'next step') {
          if (stepIndex < steps.length - 1) goToStep(stepIndex + 1);
          return;
        }
        if (lower === 'previous' || lower === 'previous step' || lower === 'back') {
          if (stepIndex > 0) goToStep(stepIndex - 1);
          return;
        }
        if (lower === 'repeat' || lower === 'say again') {
          handleRepeat();
          return;
        }
        if (lower === 'explain' || lower === 'explain more') {
          callCompanion('explain');
          return;
        }
        callCompanion('ask', clean);
      }
    };

    rec.onerror = (ev) => {
      setListening(false);
      setMicError(
        ev.error === 'not-allowed'
          ? 'Microphone permission was denied. Allow microphone access in browser settings to ask by voice.'
          : `Could not capture speech (${ev.error || 'microphone error'}). You can type your question instead.`
      );
    };

    rec.onend = () => {
      setListening(false);
    };

    recognitionRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
      setMicError('Could not start microphone listening right now.');
    }
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-white text-neutral-950 dark:bg-neutral-950 dark:text-neutral-50"
      role="dialog"
      aria-modal="true"
      aria-label={`AI Cooking Companion for ${recipe.title}`}
    >
      {/* Top Studio Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 bg-white/95 px-4 py-3 backdrop-blur-sm sm:px-6 dark:border-neutral-800 dark:bg-neutral-950/95">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {challengeMode ? 'World Cooking Challenge · ' : ''}AI Cooking Companion ·{' '}
              {countryCodeToFlag(recipe.countryCode)} {recipe.countryName}
            </span>
          </p>
          <h2 className="truncate font-serif text-lg font-medium sm:text-xl">
            {recipe.title}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {/* Language Switcher */}
          <div className="relative inline-flex items-center">
            <Globe className="pointer-events-none absolute start-2.5 h-3.5 w-3.5 text-neutral-500" />
            <select
              aria-label="Companion language"
              value={language.code}
              onChange={(e) => handleLanguageChange(e.target.value as LanguageCode)}
              className="h-9 rounded-lg border border-neutral-300 bg-white ps-8 pe-2 text-xs font-medium dark:border-neutral-700 dark:bg-neutral-900"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeName} ({l.name})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setAutoSpeak((v) => !v)}
            aria-label={autoSpeak ? 'Mute automatic voice' : 'Enable automatic voice'}
            title={autoSpeak ? 'Auto-speak ON' : 'Auto-speak OFF'}
            className={`flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium ${
              autoSpeak
                ? 'border-neutral-950 bg-neutral-950 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950'
                : 'border-neutral-300 text-neutral-600 dark:border-neutral-700 dark:text-neutral-400'
            }`}
          >
            {autoSpeak ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{autoSpeak ? 'Voice On' : 'Muted'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              stopAllVoice();
              onClose();
            }}
            aria-label="Close AI Cooking Companion"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-300 hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="h-1 w-full bg-neutral-200 dark:bg-neutral-800">
        <div
          className="h-full bg-neutral-950 transition-all duration-300 dark:bg-neutral-50"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Main Split Workspace */}
      <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-6 overflow-y-auto px-4 py-5 sm:px-6 lg:grid-cols-12 lg:py-6">
        {/* Left Column: Current Step + Voice Transport + Timer + Actions */}
        <section className="flex flex-col gap-5 lg:col-span-7">
          <div className="rounded-3xl border border-neutral-200 bg-neutral-50 p-5 sm:p-7 dark:border-neutral-800 dark:bg-neutral-900/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs tracking-widest uppercase text-neutral-500">
                Step {String(stepIndex + 1).padStart(2, '0')} of{' '}
                {String(steps.length).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={() => setShowIngredients((s) => !s)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium lg:hidden dark:border-neutral-700 dark:bg-neutral-950"
              >
                <BookOpen className="h-3.5 w-3.5" />
                {showIngredients ? 'Hide ingredients' : `Ingredients (${recipe.ingredients.length})`}
              </button>
            </div>

            <p className="mt-4 font-serif text-2xl leading-snug sm:text-3xl">
              {translatedStepText || currentStep?.instruction}
            </p>
            {translatedStepText && (
              <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
                Original: {currentStep?.instruction}
              </p>
            )}

            {/* Primary Step Action Buttons */}
            <div className="mt-6 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              <button
                type="button"
                disabled={stepIndex === 0}
                onClick={() => goToStep(stepIndex - 1)}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-4 text-xs font-medium disabled:opacity-35 dark:border-neutral-700 dark:bg-neutral-950"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous Step
              </button>

              <button
                type="button"
                onClick={handleRepeat}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-4 text-xs font-medium dark:border-neutral-700 dark:bg-neutral-950"
              >
                <Repeat className="h-4 w-4" />
                Repeat
              </button>

              <button
                type="button"
                onClick={() => callCompanion('explain')}
                disabled={loadingAI}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-4 text-xs font-medium disabled:opacity-45 dark:border-neutral-700 dark:bg-neutral-950"
              >
                <HelpCircle className="h-4 w-4" />
                Explain More
              </button>

              {stepIndex < steps.length - 1 ? (
                <button
                  type="button"
                  onClick={() => goToStep(stepIndex + 1)}
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-neutral-950 px-5 text-xs font-medium text-white dark:bg-neutral-100 dark:text-neutral-950"
                >
                  Next Step
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    stopAllVoice();
                    onComplete(recipe);
                    onClose();
                  }}
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-neutral-950 px-5 text-xs font-medium text-white dark:bg-neutral-100 dark:text-neutral-950"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Complete Challenge
                </button>
              )}
            </div>

            {/* Voice Playback Status */}
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-neutral-200 pt-4 text-xs dark:border-neutral-800">
              <button
                type="button"
                onClick={() =>
                  speakText(translatedStepText || `Step ${stepIndex + 1}. ${currentStep?.instruction}`)
                }
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 font-medium dark:border-neutral-700 dark:bg-neutral-950"
              >
                {voiceState === 'loading' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                Read step
              </button>
              {(voiceState === 'playing' || voiceState === 'paused') && (
                <>
                  <button
                    type="button"
                    onClick={togglePauseResume}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 font-medium dark:border-neutral-700 dark:bg-neutral-950"
                  >
                    {voiceState === 'paused' ? (
                      <Play className="h-3.5 w-3.5" />
                    ) : (
                      <Pause className="h-3.5 w-3.5" />
                    )}
                    {voiceState === 'paused' ? 'Resume' : 'Pause'}
                  </button>
                  <button
                    type="button"
                    onClick={stopAllVoice}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 font-medium dark:border-neutral-700 dark:bg-neutral-950"
                  >
                    <Square className="h-3 w-3" />
                    Stop
                  </button>
                </>
              )}
              {voiceBadge && (
                <span className="text-[11px] text-neutral-500">{voiceBadge}</span>
              )}
            </div>

            {voiceWarning && (
              <p className="mt-2.5 flex items-start gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-950 dark:border-amber-900 dark:bg-amber-950/35 dark:text-amber-200">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{voiceWarning}</span>
              </p>
            )}
          </div>

          {/* Working Timer Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 p-4 dark:border-neutral-800">
            <div className="flex items-center gap-4">
              <div>
                <p className="text-[11px] text-neutral-500">Cooking Timer</p>
                <p className="font-mono text-2xl font-medium tabular-nums">
                  {secondsLeft !== null ? formatTime(secondsLeft) : '00:00'}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={secondsLeft === null || secondsLeft === 0}
                  onClick={() => setTimerRunning((r) => !r)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-neutral-950 px-3 text-xs font-medium text-white disabled:opacity-40 dark:bg-neutral-100 dark:text-neutral-950"
                >
                  {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {timerRunning ? 'Pause' : 'Start'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setSecondsLeft(
                      currentStep?.timerMinutes ? currentStep.timerMinutes * 60 : null
                    );
                  }}
                  aria-label="Reset timer"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-300 dark:border-neutral-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {[1, 3, 5, 10, 15].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setSecondsLeft(m * 60);
                  }}
                  className="rounded-md border border-neutral-200 px-2 py-1 font-mono hover:bg-neutral-100 dark:border-neutral-800 dark:hover:bg-neutral-900"
                >
                  {m}m
                </button>
              ))}
            </div>
          </div>

          {/* Safety Note */}
          <div className="flex items-start gap-2.5 rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4 text-xs text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900/40 dark:text-neutral-300">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{currentStep?.safetyNote || recipe.foodSafety}</p>
          </div>

          {/* Mobile Collapsible Ingredients */}
          {showIngredients && (
            <div className="rounded-2xl border border-neutral-200 p-4 lg:hidden dark:border-neutral-800">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Ingredients</h3>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setServings((s) => Math.max(1, s - 1))}
                    className="h-7 w-7 rounded border border-neutral-300 dark:border-neutral-700"
                  >
                    -
                  </button>
                  <span className="tabular-nums">{servings} srv</span>
                  <button
                    type="button"
                    onClick={() => setServings((s) => Math.min(24, s + 1))}
                    className="h-7 w-7 rounded border border-neutral-300 dark:border-neutral-700"
                  >
                    +
                  </button>
                </div>
              </div>
              <ul className="mt-3 space-y-2 text-xs">
                {recipe.ingredients.map((item, idx) => (
                  <li key={idx} className="flex justify-between gap-2 border-b border-neutral-100 pb-1.5 dark:border-neutral-900">
                    <span>{item.name}</span>
                    <span className="shrink-0 font-mono tabular-nums text-neutral-500">
                      {Math.round(item.amount * scale * 100) / 100} {item.unit}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Right Column: Live AI Instructor Conversation + Ingredients Reference */}
        <section className="flex flex-col gap-4 lg:col-span-5">
          {/* Quick Coach Panel */}
          <div className="flex min-h-[340px] flex-1 flex-col overflow-hidden rounded-3xl border border-neutral-200 dark:border-neutral-800">
            <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 dark:border-neutral-800">
              <span className="text-xs font-semibold">
                Ask Your Instructor ({language.nativeName})
              </span>
              <span className="text-[11px] text-neutral-500">
                {serviceStatus?.aiConfigured ? 'Live Gemini AI' : 'Setup required'}
              </span>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm max-h-[340px]">
              {!serviceStatus?.aiConfigured && turns.length === 0 && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950 dark:border-amber-900 dark:bg-amber-950/35 dark:text-amber-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Configure <strong>GEMINI_API_KEY</strong> on the server to unlock live multilingual AI answers, technique explanations, and neural voice coaching. You can still follow every step, use the timer, and listen with your browser voice right now.
                  </span>
                </div>
              )}

              {turns.map((turn) => (
                <div
                  key={turn.id}
                  className={
                    turn.role === 'user'
                      ? 'ms-8 rounded-2xl bg-neutral-950 px-3.5 py-2.5 text-xs text-white dark:bg-neutral-100 dark:text-neutral-950'
                      : 'me-4 space-y-2 rounded-2xl border border-neutral-200 bg-neutral-50 px-3.5 py-3 text-xs leading-relaxed dark:border-neutral-800 dark:bg-neutral-900'
                  }
                >
                  <p>{turn.text}</p>
                  {turn.tip && (
                    <p className="border-t border-neutral-200 pt-1.5 text-[11px] text-neutral-600 dark:border-neutral-800 dark:text-neutral-300">
                      <strong>Tip:</strong> {turn.tip}
                    </p>
                  )}
                  {turn.substitutionNote && (
                    <p className="text-[11px] text-neutral-600 dark:text-neutral-300">
                      <strong>Swap:</strong> {turn.substitutionNote}
                    </p>
                  )}
                  {turn.safetyReminder && (
                    <p className="text-[11px] text-amber-800 dark:text-amber-300">
                      <strong>Safety:</strong> {turn.safetyReminder}
                    </p>
                  )}
                  {turn.role === 'assistant' && (
                    <button
                      type="button"
                      onClick={() => speakText(turn.text)}
                      className="inline-flex items-center gap-1 pt-0.5 text-[11px] font-medium underline underline-offset-2 opacity-80 hover:opacity-100"
                    >
                      <Volume2 className="h-3 w-3" />
                      Play aloud
                    </button>
                  )}
                </div>
              ))}

              {loadingAI && (
                <div className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-xs text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Preparing your instruction in {language.name}...
                </div>
              )}

              {aiError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-950 dark:border-red-900 dark:bg-red-950/35 dark:text-red-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{aiError}</span>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Quick Prompt Chips */}
            <div className="flex gap-1.5 overflow-x-auto border-t border-neutral-200 px-3 py-2 no-scrollbar dark:border-neutral-800">
              <button
                type="button"
                onClick={() => callCompanion('substitute')}
                className="shrink-0 rounded-lg border border-neutral-200 px-2.5 py-1 text-[11px] hover:bg-neutral-100 dark:border-neutral-800 dark:hover:bg-neutral-900"
              >
                Substitutions
              </button>
              <button
                type="button"
                onClick={() => callCompanion('ask', 'How do I know when this step is properly done?')}
                className="shrink-0 rounded-lg border border-neutral-200 px-2.5 py-1 text-[11px] hover:bg-neutral-100 dark:border-neutral-800 dark:hover:bg-neutral-900"
              >
                Doneness check
              </button>
              <button
                type="button"
                onClick={() => callCompanion('ask', 'Explain the ingredient measurements for this step.')}
                className="shrink-0 rounded-lg border border-neutral-200 px-2.5 py-1 text-[11px] hover:bg-neutral-100 dark:border-neutral-800 dark:hover:bg-neutral-900"
              >
                Measurements
              </button>
              <button
                type="button"
                onClick={() => callCompanion('translate_step')}
                className="shrink-0 rounded-lg border border-neutral-200 px-2.5 py-1 text-[11px] hover:bg-neutral-100 dark:border-neutral-800 dark:hover:bg-neutral-900"
              >
                Translate step
              </button>
            </div>

            {/* Live Mic Transcript / Errors */}
            {(listening || micError) && (
              <div className="border-t border-neutral-200 bg-neutral-50 px-3 py-2 text-[11px] dark:border-neutral-800 dark:bg-neutral-900">
                {listening ? (
                  <p className="inline-flex items-center gap-2 font-medium">
                    <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                    Listening ({locale}): {liveTranscript || 'Speak your question or say "next step"...'}
                  </p>
                ) : (
                  <p className="text-red-600 dark:text-red-400">{micError}</p>
                )}
              </div>
            )}

            {/* Question Input + Voice Mic Button */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const q = question.trim();
                if (!q || loadingAI) return;
                setQuestion('');
                callCompanion('ask', q);
              }}
              className="flex items-center gap-2 border-t border-neutral-200 p-3 dark:border-neutral-800"
            >
              <button
                type="button"
                onClick={handleVoiceInput}
                aria-label={listening ? 'Stop listening' : 'Speak your question'}
                title={
                  speechRecSupported
                    ? listening
                      ? 'Stop listening'
                      : `Speak in ${language.name}`
                    : 'Speech recognition unavailable in this browser'
                }
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition ${
                  listening
                    ? 'border-red-600 bg-red-600 text-white'
                    : 'border-neutral-300 hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900'
                }`}
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>

              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={`Ask in ${language.name} while cooking...`}
                className="h-10 flex-1 rounded-xl border border-neutral-300 bg-white px-3 text-xs dark:border-neutral-700 dark:bg-neutral-950"
              />

              <button
                type="submit"
                disabled={!question.trim() || loadingAI}
                aria-label="Send question"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neutral-950 text-white disabled:opacity-40 dark:bg-neutral-100 dark:text-neutral-950"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>

          {/* Desktop Ingredients Reference */}
          <aside className="hidden rounded-2xl border border-neutral-200 p-4 lg:block dark:border-neutral-800">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Ingredients
              </h3>
              <div className="flex items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setServings((s) => Math.max(1, s - 1))}
                  className="h-6 w-6 rounded border border-neutral-300 dark:border-neutral-700"
                >
                  -
                </button>
                <span className="tabular-nums">{servings} srv</span>
                <button
                  type="button"
                  onClick={() => setServings((s) => Math.min(24, s + 1))}
                  className="h-6 w-6 rounded border border-neutral-300 dark:border-neutral-700"
                >
                  +
                </button>
              </div>
            </div>
            <ul className="mt-3 max-h-44 space-y-1.5 overflow-y-auto text-xs">
              {recipe.ingredients.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-baseline justify-between gap-2 border-b border-neutral-100 pb-1 dark:border-neutral-900"
                >
                  <span className="text-neutral-700 dark:text-neutral-300">{item.name}</span>
                  <span className="shrink-0 font-mono tabular-nums text-neutral-500">
                    {Math.round(item.amount * scale * 100) / 100} {item.unit}
                  </span>
                </li>
              ))}
            </ul>
          </aside>
        </section>
      </div>
    </div>
  );
};
