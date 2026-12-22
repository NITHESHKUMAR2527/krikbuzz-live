import { useState } from 'react';
import { Bot, CheckCircle2, RotateCcw, Send, ShieldAlert, Sparkles, User as UserIcon } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Badge, Card, Input } from '@/components/ui/Primitives';
import { cn } from '@/lib/utils';

const SUGGESTIONS = [
  'Who is the top scorer?',
  'How many wickets have fallen?',
  'What is the current run rate?',
  'Who is bowling right now?',
  'How many sixes have been scored?',
  'What happened in the last over?',
  'Which batter has the highest strike rate?',
  'How many runs are needed to win?',
];

interface Msg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  facts?: string[];
  refused?: boolean;
  source?: string;
  intent?: string;
}

const WELCOME_MSG: Msg = {
  id: 'welcome',
  role: 'assistant',
  text: 'Ask me anything about this match. Every statistical answer is grounded strictly in verified database records — I never invent numbers.',
  source: 'verified-engine',
};

export function AskMatchPanel({ matchId }: { matchId: string }) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([WELCOME_MSG]);

  const submitQuestion = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || loading) return;
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text: trimmed }]);
    setQuestion('');
    setLoading(true);
    try {
      const res = await api.askMatch(matchId, trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.answer,
          facts: res.facts,
          refused: res.refused,
          source: res.source,
          intent: res.intent,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: err instanceof ApiError ? err.message : 'Unable to reach AI assistant right now.',
          refused: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="p-4 sm:p-5 flex flex-col h-[540px]">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#9CAFC3]/12">
        <div>
          <h3 className="font-display text-base font-bold text-[#F8FAFC] flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#A78BFA]" />
            ASK THE MATCH
          </h3>
          <p className="text-[11px] text-[#9CAFC3]">Verified DB facts • Zero hallucination</p>
        </div>
        <div className="flex items-center gap-1.5">
          <Badge variant="ai">Grounded AI</Badge>
          {messages.length > 1 && (
            <button
              type="button"
              onClick={() => setMessages([WELCOME_MSG])}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#9CAFC3]/20 text-[#9CAFC3] hover:text-white hover:bg-[#1B2940] cursor-pointer"
              title="Clear conversation"
              aria-label="Clear Ask the Match conversation"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Suggested Prompts */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-2.5 border-b border-[#9CAFC3]/10">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            disabled={loading}
            onClick={() => submitQuestion(s)}
            className="shrink-0 rounded-full border border-[#A78BFA]/25 bg-[#A78BFA]/8 px-3 py-1 text-[11px] text-[#E2E8F0] hover:bg-[#A78BFA]/20 hover:border-[#A78BFA]/50 transition-colors cursor-pointer disabled:opacity-50"
          >
            {s}
          </button>
        ))}
      </div>

      {/* Conversation */}
      <div className="flex-1 overflow-y-auto py-3 space-y-3 pr-1" aria-live="polite">
        {messages.map((m) => (
          <div key={m.id} className={cn('flex items-start gap-2.5', m.role === 'user' && 'flex-row-reverse')}>
            <div
              className={cn(
                'h-7 w-7 rounded-lg flex items-center justify-center shrink-0 border',
                m.role === 'user'
                  ? 'bg-[#00B8FF]/15 border-[#00B8FF]/35 text-[#00B8FF]'
                  : 'bg-[#A78BFA]/15 border-[#A78BFA]/35 text-[#A78BFA]'
              )}
            >
              {m.role === 'user' ? <UserIcon className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
            </div>
            <div className={cn('max-w-[85%] space-y-1.5', m.role === 'user' && 'items-end flex flex-col')}>
              <div
                className={cn(
                  'rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed',
                  m.role === 'user'
                    ? 'bg-[#00B8FF]/15 border border-[#00B8FF]/30 text-[#F8FAFC]'
                    : m.refused
                    ? 'bg-[#F5B942]/10 border border-[#F5B942]/30 text-[#F8FAFC]'
                    : 'bg-[#0F1726] border border-[#A78BFA]/22 text-[#F8FAFC]'
                )}
              >
                {m.text}
              </div>

              {m.role === 'assistant' && m.facts && m.facts.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {m.facts.map((fact, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#16D9A0]/10 border border-[#16D9A0]/25 px-2 py-0.5 text-[10px] text-[#16D9A0]"
                    >
                      <CheckCircle2 className="h-2.5 w-2.5 shrink-0" />
                      {fact}
                    </span>
                  ))}
                </div>
              )}

              {m.role === 'assistant' && m.source && (
                <div className="flex items-center gap-1.5 text-[10px] text-[#9CAFC3]">
                  {m.refused ? (
                    <span className="flex items-center gap-1 text-[#F5B942]">
                      <ShieldAlert className="h-3 w-3" /> Safe refusal — unverified or out-of-scope
                    </span>
                  ) : (
                    <span>
                      Source: <strong className="text-[#A78BFA]">{m.source}</strong>
                      {m.intent ? ` • ${m.intent}` : ''}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-[#A78BFA] pl-9" role="status">
            <span className="inline-flex gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#A78BFA] animate-bounce" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#A78BFA] animate-bounce [animation-delay:120ms]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#A78BFA] animate-bounce [animation-delay:240ms]" />
            </span>
            Querying verified match records...
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitQuestion(question);
        }}
        className="flex items-center gap-2 pt-3 border-t border-[#9CAFC3]/12"
      >
        <Input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setQuestion('');
          }}
          placeholder="Ask e.g. Who is the top scorer?"
          maxLength={400}
          aria-label="Ask the Match question"
        />
        <Button type="submit" variant="ai" disabled={loading || !question.trim()} aria-label="Submit question">
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </Card>
  );
}
