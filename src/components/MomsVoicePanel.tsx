import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
} from 'lucide-react';
import { LanguageConfig, Recipe } from '../types';

interface MomsVoicePanelProps {
  recipe: Recipe;
  language: LanguageConfig;
  translatedIngredients?: string[];
  translatedInstructions?: string[];
  compact?: boolean;
}

type VoiceMode = 'idle' | 'ingredients' | 'instructions';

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
  sw: ['sw-KE', 'sw-TZ', 'sw'],
  tr: ['tr-TR', 'tr'],
  ru: ['ru-RU', 'ru'],
};

export const MomsVoicePanel: React.FC<MomsVoicePanelProps> = ({
  recipe,
  language,
  translatedIngredients,
  translatedInstructions,
  compact = false,
}) => {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedLang, setSelectedLang] = useState<string>(language.code === 'am' ? 'am' : language.code);
  const [mode, setMode] = useState<VoiceMode>('idle');
  const [stepIdx, setStepIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [rate, setRate] = useState(0.95);

  useEffect(() => {
    if (!supported) return;
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.addEventListener?.('voiceschanged', load);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', load);
      window.speechSynthesis.cancel();
    };
  }, [supported]);

  useEffect(() => {
    setSelectedLang(language.code);
  }, [language.code]);

  const matchedVoice = useMemo(() => {
    const prefixes = LANG_MATCH[selectedLang] ?? [selectedLang];
    for (const p of prefixes) {
      const exact = voices.find((v) => v.lang.toLowerCase() === p.toLowerCase());
      if (exact) return exact;
      const partial = voices.find((v) => v.lang.toLowerCase().startsWith(p.toLowerCase()));
      if (partial) return partial;
    }
    return null;
  }, [voices, selectedLang]);

  const ingredientLines = useMemo(
    () =>
      recipe.ingredients.map((item, idx) =>
        translatedIngredients?.[idx]
          ? `${item.amount} ${item.unit} ${translatedIngredients[idx]}`
          : `${item.amount} ${item.unit} ${item.name}`
      ),
    [recipe.ingredients, translatedIngredients]
  );

  const instructionLines = useMemo(
    () =>
      recipe.instructions.map(
        (step, idx) => `Step ${idx + 1}. ${translatedInstructions?.[idx] ?? step.instruction}`
      ),
    [recipe.instructions, translatedInstructions]
  );

  const speakText = (text: string, onEndCallback?: () => void) => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = rate;
    if (matchedVoice) {
      utter.voice = matchedVoice;
      utter.lang = matchedVoice.lang;
    } else {
      utter.lang = (LANG_MATCH[selectedLang]?.[0]) ?? selectedLang;
    }
    utter.onend = () => {
      if (onEndCallback) onEndCallback();
      else setMode('idle');
    };
    utter.onerror = () => {
      setMode('idle');
      setPaused(false);
    };
    setPaused(false);
    window.speechSynthesis.speak(utter);
  };

  const readIngredients = () => {
    setMode('ingredients');
    setStepIdx(0);
    speakText(
      `Ingredients for ${recipe.title}. ${ingredientLines.join('. ')}`,
      () => setMode('idle')
    );
  };

  const readInstructionAt = (index: number) => {
    const safeIdx = Math.max(0, Math.min(instructionLines.length - 1, index));
    setMode('instructions');
    setStepIdx(safeIdx);
    speakText(instructionLines[safeIdx], () => {
      if (safeIdx < instructionLines.length - 1) {
        readInstructionAt(safeIdx + 1);
      } else {
        setMode('idle');
      }
    });
  };

  const handlePauseResume = () => {
    if (!supported || mode === 'idle') return;
    if (paused) {
      window.speechSynthesis.resume();
      setPaused(false);
    } else {
      window.speechSynthesis.pause();
      setPaused(true);
    }
  };

  const handleStop = () => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setMode('idle');
    setPaused(false);
  };

  if (!supported) {
    return (
      <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-xs text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400">
        Mom’s Voice is unavailable because this browser does not support Text-to-Speech (SpeechSynthesis).
      </div>
    );
  }

  return (
    <div
      className={`rounded-2xl border border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900/60 ${
        compact ? 'p-4' : 'p-5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Volume2 className="h-5 w-5 text-neutral-950 dark:text-neutral-100" />
          <div>
            <h3 className="text-sm font-semibold text-neutral-950 dark:text-neutral-50">
              Mom’s Voice — Cooking Assistant
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {mode === 'idle'
                ? 'Hands-free browser speech guidance'
                : mode === 'ingredients'
                ? 'Reading ingredients aloud...'
                : `Reading instruction ${stepIdx + 1} of ${instructionLines.length}${paused ? ' (paused)' : ''}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Voice language"
            value={selectedLang}
            onChange={(e) => {
              handleStop();
              setSelectedLang(e.target.value);
            }}
            className="h-8 rounded-lg border border-neutral-300 bg-white px-2 text-xs dark:border-neutral-700 dark:bg-neutral-950"
          >
            <option value="en">English</option>
            <option value="am">Amharic (አማርኛ)</option>
            <option value="ar">Arabic (العربية)</option>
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

          <select
            aria-label="Speech speed"
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            className="h-8 rounded-lg border border-neutral-300 bg-white px-2 text-xs tabular-nums dark:border-neutral-700 dark:bg-neutral-950"
          >
            <option value={0.8}>0.8× Slow</option>
            <option value={0.95}>1.0× Normal</option>
            <option value={1.15}>1.15× Fast</option>
          </select>
        </div>
      </div>

      {/* Honest voice availability warning */}
      {!matchedVoice && voices.length > 0 && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950 dark:border-amber-900 dark:bg-amber-950/35 dark:text-amber-200">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            No native <strong>{selectedLang.toUpperCase()}</strong> voice is installed on this browser/device. Audio playback may sound unavailable or fall back to your system default voice.
          </span>
        </div>
      )}

      {/* Playback controls */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={readIngredients}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-950 dark:hover:bg-neutral-800"
        >
          <Play className="h-3.5 w-3.5" />
          Read ingredients
        </button>

        <button
          type="button"
          onClick={() => readInstructionAt(mode === 'instructions' ? stepIdx : 0)}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-neutral-950 px-3.5 text-xs font-medium text-white hover:opacity-90 dark:bg-neutral-100 dark:text-neutral-950"
        >
          <Play className="h-3.5 w-3.5" />
          {mode === 'instructions' ? 'Restart step' : 'Read instructions'}
        </button>

        {mode !== 'idle' && (
          <>
            <button
              type="button"
              onClick={handlePauseResume}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-medium dark:border-neutral-700 dark:bg-neutral-950"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              {paused ? 'Resume' : 'Pause'}
            </button>

            <button
              type="button"
              onClick={() =>
                mode === 'ingredients'
                  ? readIngredients()
                  : readInstructionAt(stepIdx)
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-medium dark:border-neutral-700 dark:bg-neutral-950"
              aria-label="Repeat"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Repeat
            </button>

            {mode === 'instructions' && (
              <>
                <button
                  type="button"
                  disabled={stepIdx === 0}
                  onClick={() => readInstructionAt(stepIdx - 1)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-300 bg-white disabled:opacity-40 dark:border-neutral-700 dark:bg-neutral-950"
                  aria-label="Previous step"
                >
                  <SkipBack className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={stepIdx >= instructionLines.length - 1}
                  onClick={() => readInstructionAt(stepIdx + 1)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-300 bg-white disabled:opacity-40 dark:border-neutral-700 dark:bg-neutral-950"
                  aria-label="Next step"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleStop}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-medium dark:border-neutral-700 dark:bg-neutral-950"
              aria-label="Stop"
            >
              <Square className="h-3 w-3" />
              Stop
            </button>
          </>
        )}
      </div>
    </div>
  );
};
