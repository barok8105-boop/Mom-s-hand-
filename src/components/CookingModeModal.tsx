import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { LanguageCode, Recipe } from '../types';
import { countryCodeToFlag } from '../lib/flags';

interface CookingModeModalProps {
  recipe: Recipe;
  initialServings: number;
  initialLanguage?: LanguageCode;
  translatedSteps?: string[];
  translatedIngredients?: string[];
  onClose: () => void;
  onComplete: () => void;
}

const LANG_MATCH: Record<string, string[]> = {
  am: ['am-ET', 'am'],
  en: ['en-US', 'en-GB', 'en'],
  ar: ['ar-SA', 'ar-EG', 'ar'],
  fr: ['fr-FR', 'fr'],
  es: ['es-ES', 'es-MX', 'es'],
  pt: ['pt-BR', 'pt-PT', 'pt'],
  de: ['de-DE', 'de'],
  it: ['it-IT', 'it'],
  zh: ['zh-CN', 'zh'],
  ja: ['ja-JP', 'ja'],
  ko: ['ko-KR', 'ko'],
  hi: ['hi-IN', 'hi'],
  tr: ['tr-TR', 'tr'],
  ru: ['ru-RU', 'ru'],
};

export const CookingModeModal: React.FC<CookingModeModalProps> = ({
  recipe,
  initialServings,
  initialLanguage = 'en',
  translatedSteps,
  translatedIngredients,
  onClose,
  onComplete,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [servings, setServings] = useState(initialServings);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(
    recipe.instructions[0]?.timerMinutes ? recipe.instructions[0].timerMinutes * 60 : null
  );
  const [timerRunning, setTimerRunning] = useState(false);

  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceLang, setVoiceLang] = useState<string>(initialLanguage);
  const [voiceStatus, setVoiceStatus] = useState<'idle' | 'speaking' | 'paused'>('idle');

  const steps = recipe.instructions;
  const currentStep = steps[stepIndex];
  const currentText = translatedSteps?.[stepIndex] ?? currentStep.instruction;
  const scale = servings / recipe.servings;
  const progress = Math.round(((stepIndex + 1) / steps.length) * 100);

  useEffect(() => {
    if (!speechSupported) return;
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.addEventListener?.('voiceschanged', load);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', load);
      window.speechSynthesis.cancel();
    };
  }, [speechSupported]);

  const matchedVoice = useMemo(() => {
    const prefixes = LANG_MATCH[voiceLang] ?? [voiceLang];
    for (const p of prefixes) {
      const exact = voices.find((v) => v.lang.toLowerCase() === p.toLowerCase());
      if (exact) return exact;
      const partial = voices.find((v) => v.lang.toLowerCase().startsWith(p.toLowerCase()));
      if (partial) return partial;
    }
    return null;
  }, [voices, voiceLang]);

  useEffect(() => {
    setTimerRunning(false);
    setSecondsLeft(currentStep.timerMinutes ? currentStep.timerMinutes * 60 : null);
    if (speechSupported) {
      window.speechSynthesis.cancel();
      setVoiceStatus('idle');
    }
  }, [stepIndex, currentStep.timerMinutes, speechSupported]);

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
          osc.frequency.value = 660;
          osc.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.35);
        }
      } catch {
        // Ignore audio restrictions
      }
      return;
    }
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, secondsLeft]);

  const speak = (text: string) => {
    if (!speechSupported) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.95;
    if (matchedVoice) {
      utter.voice = matchedVoice;
      utter.lang = matchedVoice.lang;
    } else {
      utter.lang = LANG_MATCH[voiceLang]?.[0] ?? voiceLang;
    }
    utter.onend = () => setVoiceStatus('idle');
    utter.onerror = () => setVoiceStatus('idle');
    setVoiceStatus('speaking');
    window.speechSynthesis.speak(utter);
  };

  const readCurrentStep = () => {
    speak(`Step ${stepIndex + 1}. ${currentText}`);
  };

  const readIngredients = () => {
    const list = recipe.ingredients
      .map((item, idx) => {
        const qty = Math.round(item.amount * scale * 100) / 100;
        const name = translatedIngredients?.[idx] ?? item.name;
        return `${qty} ${item.unit} ${name}`;
      })
      .join('. ');
    speak(`Ingredients for ${servings} servings of ${recipe.title}. ${list}`);
  };

  const togglePauseResume = () => {
    if (!speechSupported || voiceStatus === 'idle') return;
    if (voiceStatus === 'paused') {
      window.speechSynthesis.resume();
      setVoiceStatus('speaking');
    } else {
      window.speechSynthesis.pause();
      setVoiceStatus('paused');
    }
  };

  const stopVoice = () => {
    if (!speechSupported) return;
    window.speechSynthesis.cancel();
    setVoiceStatus('idle');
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
      aria-label={`Cooking Mode for ${recipe.title}`}
    >
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 px-5 py-4 dark:border-neutral-800">
        <div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {countryCodeToFlag(recipe.countryCode)} {recipe.countryName} · Cooking Mode · Step{' '}
            {stepIndex + 1} of {steps.length}
          </p>
          <h2 className="font-serif text-xl font-medium">{recipe.title}</h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Exit cooking mode"
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-neutral-300 hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
        >
          <X className="h-4 w-4" />
        </button>
      </header>

      {/* Progress Bar */}
      <div className="h-1 w-full bg-neutral-200 dark:bg-neutral-800">
        <div
          className="h-full bg-neutral-950 transition-all duration-300 dark:bg-neutral-50"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Main Content */}
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-between overflow-y-auto px-6 py-8 lg:flex-row lg:items-start lg:gap-12">
        <div className="flex-1">
          <div className="font-mono text-xs tracking-widest uppercase text-neutral-500 dark:text-neutral-400">
            Step {String(stepIndex + 1).padStart(2, '0')}
          </div>
          <p className="mt-4 font-serif text-2xl leading-snug sm:text-3xl lg:text-4xl">
            {currentText}
          </p>

          {/* Mom's Voice Transport Bar */}
          {speechSupported ? (
            <div className="mt-7 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-semibold">
                  <Volume2 className="h-4 w-4" />
                  Mom’s Voice
                </span>
                <select
                  aria-label="Cooking Mode voice language"
                  value={voiceLang}
                  onChange={(e) => {
                    stopVoice();
                    setVoiceLang(e.target.value);
                  }}
                  className="h-8 rounded-lg border border-neutral-300 bg-white px-2 text-xs dark:border-neutral-700 dark:bg-neutral-950"
                >
                  <option value="en">English</option>
                  <option value="am">Amharic (አማርኛ)</option>
                  <option value="ar">Arabic</option>
                  <option value="fr">French</option>
                  <option value="es">Spanish</option>
                  <option value="it">Italian</option>
                  <option value="de">German</option>
                  <option value="pt">Portuguese</option>
                  <option value="zh">Chinese</option>
                  <option value="ja">Japanese</option>
                  <option value="ko">Korean</option>
                  <option value="hi">Hindi</option>
                  <option value="tr">Turkish</option>
                  <option value="ru">Russian</option>
                </select>
              </div>

              {!matchedVoice && voices.length > 0 && (
                <p className="mt-2.5 flex items-start gap-1.5 text-[11px] text-amber-800 dark:text-amber-300">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  No native {voiceLang.toUpperCase()} voice installed on this device; browser default voice will be used if available.
                </p>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={readCurrentStep}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-neutral-950 px-3 text-xs font-medium text-white dark:bg-neutral-100 dark:text-neutral-950"
                >
                  <Play className="h-3.5 w-3.5" />
                  Read step
                </button>
                <button
                  type="button"
                  onClick={readIngredients}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-medium dark:border-neutral-700 dark:bg-neutral-950"
                >
                  Read ingredients
                </button>
                {voiceStatus !== 'idle' && (
                  <>
                    <button
                      type="button"
                      onClick={togglePauseResume}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-medium dark:border-neutral-700 dark:bg-neutral-950"
                    >
                      {voiceStatus === 'paused' ? (
                        <Play className="h-3.5 w-3.5" />
                      ) : (
                        <Pause className="h-3.5 w-3.5" />
                      )}
                      {voiceStatus === 'paused' ? 'Resume' : 'Pause'}
                    </button>
                    <button
                      type="button"
                      onClick={readCurrentStep}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-medium dark:border-neutral-700 dark:bg-neutral-950"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Repeat
                    </button>
                    <button
                      type="button"
                      onClick={stopVoice}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-medium dark:border-neutral-700 dark:bg-neutral-950"
                    >
                      <Square className="h-3 w-3" />
                      Stop
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <p className="mt-6 text-xs text-neutral-500">
              Voice narration (SpeechSynthesis) is unavailable in this browser.
            </p>
          )}

          {secondsLeft !== null && (
            <div className="mt-6 inline-flex flex-wrap items-center gap-4 rounded-2xl border border-neutral-200 bg-neutral-50 px-5 py-4 dark:border-neutral-800 dark:bg-neutral-900">
              <div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">Step timer</p>
                <p className="font-mono text-3xl font-medium tabular-nums">
                  {formatTime(secondsLeft)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-neutral-950 px-4 text-sm font-medium text-white dark:bg-neutral-100 dark:text-neutral-950"
                >
                  {timerRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {timerRunning ? 'Pause' : 'Start'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setSecondsLeft((currentStep.timerMinutes ?? 1) * 60);
                  }}
                  aria-label="Reset timer"
                  className="flex h-11 w-11 items-center justify-center rounded-lg border border-neutral-300 dark:border-neutral-700"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {(currentStep.safetyNote || stepIndex === 0 || stepIndex === steps.length - 1) && (
            <div className="mt-6 flex items-start gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-sm text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
              <p>{currentStep.safetyNote ?? recipe.foodSafety}</p>
            </div>
          )}
        </div>

        {/* Adjustable Ingredients Reference */}
        <aside className="mt-8 w-full shrink-0 border-t border-neutral-200 pt-6 lg:mt-0 lg:w-72 lg:border-t-0 lg:border-s lg:ps-8 lg:pt-0 dark:border-neutral-800">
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
          <ul className="mt-4 space-y-2.5 text-sm">
            {recipe.ingredients.map((item, idx) => {
              const qty = Math.round(item.amount * scale * 100) / 100;
              return (
                <li
                  key={idx}
                  className="flex items-baseline justify-between gap-3 border-b border-neutral-100 pb-2 dark:border-neutral-900"
                >
                  <span className="text-neutral-700 dark:text-neutral-300">
                    {translatedIngredients?.[idx] ?? item.name}
                  </span>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-neutral-500">
                    {qty} {item.unit}
                  </span>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>

      {/* Footer Navigation */}
      <footer className="flex items-center justify-between border-t border-neutral-200 px-5 py-4 dark:border-neutral-800">
        <button
          type="button"
          onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
          disabled={stepIndex === 0}
          className="inline-flex h-12 items-center gap-2 rounded-xl border border-neutral-300 px-5 text-sm font-medium disabled:opacity-35 dark:border-neutral-700"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </button>

        {stepIndex < steps.length - 1 ? (
          <button
            type="button"
            onClick={() => setStepIndex((i) => i + 1)}
            className="inline-flex h-12 items-center gap-2 rounded-xl bg-neutral-950 px-6 text-sm font-medium text-white dark:bg-neutral-100 dark:text-neutral-950"
          >
            Next step
            <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              onComplete();
              onClose();
            }}
            className="inline-flex h-12 items-center gap-2 rounded-xl bg-neutral-950 px-6 text-sm font-medium text-white dark:bg-neutral-100 dark:text-neutral-950"
          >
            Finish & Collect Passport Stamp
          </button>
        )}
      </footer>
    </div>
  );
};
