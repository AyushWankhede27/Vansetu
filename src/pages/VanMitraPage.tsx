import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink, Mic, Send, Volume2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useApp } from '../context/AppContext';
import { LANGUAGE_NAMES } from '../shared/i18n';
import { STATUS_LABELS } from '../shared/rules';
import type { LanguageCode } from '../shared/types';
import { Button, Card, Input, StatusText, statusToTone } from '../components/ui/primitives';

interface Citation {
  title: string;
  date: string;
  clause: string;
  sourceUrl: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  mode?: 'gemini' | 'local_faq';
  notice?: string;
  citations?: Citation[];
  suggestTicket?: boolean;
}

interface MyStatusItem {
  referenceCode: string;
  schemeCode: string;
  status: string;
  nextActionLabel: string;
  nextResponsibleName: string;
  deadlineAt?: string;
}

const SUGGESTED = [
  'What should I do if my income certificate is cropped?',
  'Does a delayed institution confirmation reject my NFST application?',
  'What are the demo eligibility checks for NOS?',
  'Can VanMitra tell me my selection probability?',
];

export function VanMitraPage() {
  const { user, language, setLanguage, notify } = useApp();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hello, I am VanMitra. Ask me about NFST and NOS demo scheme guides, document clarity rules, or overdue institution escalation. I cite approved demo circulars and cannot predict selection or make decisions.',
      mode: 'local_faq',
    },
  ]);

  const { data: myStatus } = useQuery({
    queryKey: ['vanmitra-my-status', user?.id],
    queryFn: () => apiRequest<{ applications: MyStatusItem[] }>('/vanmitra/my-status'),
    enabled: user?.role === 'student',
  });

  async function ask(question: string) {
    const trimmed = question.trim();
    if (!trimmed) return;
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    try {
      const reply = await apiRequest<{
        mode: 'gemini' | 'local_faq';
        answer: string;
        citations: Citation[];
        suggestTicket: boolean;
        notice?: string;
      }>('/vanmitra/ask', {
        method: 'POST',
        body: JSON.stringify({ question: trimmed, language }),
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: reply.answer,
          mode: reply.mode,
          citations: reply.citations,
          suggestTicket: reply.suggestTicket,
          notice: reply.notice,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: err instanceof Error ? err.message : 'Unable to reach VanMitra right now.',
          suggestTicket: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function startSpeechInput() {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => { lang: string; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; start: () => void }; webkitSpeechRecognition?: new () => { lang: string; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; start: () => void } }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => { lang: string; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; start: () => void } }).webkitSpeechRecognition;
    if (!SpeechRec) {
      notify('Speech input is not supported in this browser; please type your question.', 'info');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = language === 'hi' ? 'hi-IN' : language === 'mr' ? 'mr-IN' : 'en-IN';
    rec.onresult = (e) => {
      const text = e.results?.[0]?.[0]?.transcript;
      if (text) setInput(text);
    };
    rec.start();
  }

  function speakText(text: string) {
    if (!('speechSynthesis' in window)) {
      notify('Speech output is not supported in this browser.', 'info');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = language === 'hi' ? 'hi-IN' : language === 'mr' ? 'mr-IN' : 'en-IN';
    window.speechSynthesis.speak(utter);
  }

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">VanMitra guidance</h1>
            <p className="text-sm text-[#4B5D6B] dark:text-[#B0C2BE] mt-0.5">
              Grounded in versioned demo circulars. Private student records are never included in AI prompts.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-[10px] bg-[#E8EFEC] dark:bg-[#142925] self-start">
            {(['en', 'hi', 'mr'] as LanguageCode[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLanguage(code)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  language === code
                    ? 'bg-white dark:bg-[#1F3A34] text-[#0B5D46] dark:text-[#5EEAD4] shadow-sm'
                    : 'text-[#4B5D6B] dark:text-[#B0C2BE]'
                }`}
              >
                {LANGUAGE_NAMES[code]}
              </button>
            ))}
          </div>
        </div>

        <Card className="p-4 sm:p-5 space-y-4 min-h-[420px] flex flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto max-h-[520px] pr-1">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-[14px] px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#0B5D46] text-white'
                      : 'bg-[#F3F7F5] dark:bg-[#182C28] text-[#102A43] dark:text-[#F1F5F4] border border-[#DCE5E1] dark:border-[#26403A]'
                  }`}
                >
                  {msg.role === 'assistant' && msg.mode && (
                    <div className="flex items-center justify-between gap-3 mb-1.5 text-[11px] text-[#4B5D6B] dark:text-[#B0C2BE]">
                      <span>
                        {msg.mode === 'gemini' ? 'Server-side Gemini + circular retrieval' : 'Local FAQ retrieval mode'}
                      </span>
                      <button
                        type="button"
                        onClick={() => speakText(msg.text)}
                        aria-label="Read answer aloud"
                        className="p-1 hover:text-[#0B5D46] dark:hover:text-[#5EEAD4]"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <p className="whitespace-pre-line">{msg.text}</p>
                  {msg.notice && (
                    <p className="mt-2 text-xs text-[#8A4B00] dark:text-[#FCD34D]">{msg.notice}</p>
                  )}
                  {msg.citations && msg.citations.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-[#D9E2DF] dark:border-[#2A4741] space-y-1.5">
                      <p className="text-[11px] font-semibold text-[#4B5D6B] dark:text-[#B0C2BE]">Sources cited</p>
                      {msg.citations.map((c) => (
                        <a
                          key={`${c.title}-${c.clause}`}
                          href={c.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1.5 text-xs text-[#0B5D46] dark:text-[#5EEAD4] hover:underline"
                        >
                          <span className="truncate">
                            {c.title} · {c.clause} ({c.date})
                          </span>
                          <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                  )}
                  {msg.suggestTicket && (
                    <div className="mt-3">
                      <Link
                        to="/help"
                        className="inline-flex items-center text-xs font-semibold text-[#0B5D46] dark:text-[#5EEAD4] underline"
                      >
                        Raise a support ticket with a Grievance Officer
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">Checking approved demo circulars...</p>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void ask(input);
            }}
            className="pt-3 border-t border-[#E6ECEA] dark:border-[#1E332E] flex items-center gap-2"
          >
            <label htmlFor="vanmitra-input" className="sr-only">
              Ask VanMitra a question
            </label>
            <Input
              id="vanmitra-input"
              placeholder="Ask about NFST, NOS, cropped documents, or deadlines..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1"
            />
            <Button type="button" variant="secondary" size="md" onClick={startSpeechInput} aria-label="Voice input">
              <Mic className="w-4 h-4" />
            </Button>
            <Button type="submit" disabled={loading || !input.trim()}>
              <Send className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Ask</span>
            </Button>
          </form>
        </Card>
      </div>

      <div className="lg:col-span-4 space-y-4">
        <Card className="p-5">
          <h2 className="font-semibold text-sm mb-3">Suggested questions</h2>
          <div className="space-y-2">
            {SUGGESTED.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void ask(q)}
                className="w-full text-left text-xs leading-relaxed p-3 rounded-[10px] border border-[#DCE5E1] dark:border-[#26403A] hover:border-[#0B5D46] hover:bg-[#F7F9F8] dark:hover:bg-[#182C28] transition-colors cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>
        </Card>

        {user?.role === 'student' && (
          <Card className="p-5 space-y-3">
            <h2 className="font-semibold text-sm">Your status (deterministic lookup)</h2>
            <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">
              Loaded directly from your authorised account — never shared inside AI prompts.
            </p>
            {(myStatus?.applications || []).map((app) => (
              <div key={app.referenceCode} className="pt-2.5 border-t border-[#E6ECEA] dark:border-[#1E332E] text-xs space-y-1">
                <p className="font-num font-semibold">
                  {app.referenceCode} · {app.schemeCode}
                </p>
                <StatusText
                  tone={statusToTone(app.status)}
                  label={STATUS_LABELS[app.status as keyof typeof STATUS_LABELS] || app.status}
                />
                <p className="text-[#4B5D6B] dark:text-[#B0C2BE]">{app.nextActionLabel}</p>
              </div>
            ))}
          </Card>
        )}
      </div>
    </div>
  );
}
