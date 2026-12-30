import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowUp, RotateCcw, X } from 'lucide-react';
import { LanguageConfig, Recipe, ServiceStatus } from '../types';
import { BrandMark } from './BrandMark';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

interface HelperDrawerProps {
  open: boolean;
  onClose: () => void;
  language: LanguageConfig;
  activeRecipe?: Recipe | null;
  serviceStatus: ServiceStatus | null;
  onOpenStatus: () => void;
}

const STARTER_PROMPTS = [
  'How do I use Mom’s Hand?',
  'What can I substitute for berbere spice?',
  'Safe internal temperature for chicken stew?',
  'Suggest a 30-minute dinner with lentils and onions.',
];

export const HelperDrawer: React.FC<HelperDrawerProps> = ({
  open,
  onClose,
  language,
  activeRecipe,
  serviceStatus,
  onOpenStatus,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  if (!open) return null;

  const aiConnected = serviceStatus?.aiConfigured ?? false;

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || loading) return;

    setErrorMsg(null);
    const nextMessages: ChatMessage[] = [...messages, { role: 'user', text: content }];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const recipeContext = activeRecipe
        ? `Title: ${activeRecipe.title} (${activeRecipe.countryName}). Servings: ${activeRecipe.servings}. Ingredients: ${activeRecipe.ingredients
            .map((i) => `${i.amount} ${i.unit} ${i.name}`)
            .join(', ')}. Safety: ${activeRecipe.foodSafety}`
        : '';

      const res = await fetch('/api/ai/helper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: content,
          language: language.aiName,
          recipeContext,
          history: messages.slice(-6),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || 'Mom’s Helper is currently unavailable.');
        return;
      }
      setMessages([...nextMessages, { role: 'assistant', text: data.reply }]);
    } catch {
      setErrorMsg('Network error reaching Mom’s Helper. Please verify your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs">
      <div
        className="flex h-full w-full max-w-md flex-col border-s border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950"
        role="dialog"
        aria-modal="true"
        aria-label="Mom’s Helper AI assistant"
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4 dark:border-neutral-800">
          <div className="flex items-center gap-3">
            <BrandMark className="h-6 w-6 text-neutral-950 dark:text-neutral-50" />
            <div>
              <h2 className="font-serif text-lg font-medium text-neutral-950 dark:text-neutral-50">
                Mom’s Helper
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Responding in {language.nativeName}
                {activeRecipe ? ` · Context: ${activeRecipe.title}` : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setErrorMsg(null);
                }}
                aria-label="Reset conversation"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-900"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close assistant"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {!aiConnected && (
          <div className="border-b border-neutral-200 bg-neutral-50 px-5 py-3 text-xs text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-medium">External AI setup required</p>
                <p className="mt-0.5 text-neutral-600 dark:text-neutral-400">
                  Live AI replies are currently disconnected because GEMINI_API_KEY is not configured on the server.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenStatus();
                  }}
                  className="mt-1 underline underline-offset-4 hover:opacity-75"
                >
                  View setup details
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {messages.length === 0 ? (
            <div className="space-y-5">
              <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                Ask me how to navigate Mom’s Hand, adapt a traditional dish, substitute oils or spices, convert grams to cups, or check food safety temperatures.
              </p>
              <div className="space-y-2">
                <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  Suggested questions
                </p>
                {STARTER_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="block w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-left text-sm text-neutral-800 transition hover:bg-neutral-50 dark:border-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-900"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950'
                        : 'border border-neutral-200 bg-neutral-50 text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
              {loading && (
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Thinking in {language.nativeName}...
                </p>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="mt-4 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-900 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
              {errorMsg}
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="border-t border-neutral-200 p-4 dark:border-neutral-800"
        >
          <div className="flex items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Ask anything about cooking or this site..."
              rows={2}
              className="flex-1 resize-none rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 focus-visible:border-neutral-900 focus-visible:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:focus-visible:border-neutral-300"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Send message"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-neutral-950 text-white transition hover:opacity-85 disabled:opacity-40 dark:bg-neutral-100 dark:text-neutral-950"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
