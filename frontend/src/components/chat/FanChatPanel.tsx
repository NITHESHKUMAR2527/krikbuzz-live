import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, MessageSquare, Send, ShieldCheck, Users } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuthStore } from '@/lib/authStore';
import { useMatchStore } from '@/lib/matchStore';
import { Button } from '@/components/ui/Button';
import { Badge, Card, Input } from '@/components/ui/Primitives';
import { cn, formatTimeShort, getInitials } from '@/lib/utils';

const QUICK_CHEERS = ['What a shot!', 'Brilliant bowling!', 'Big over coming!', 'Close call!'];

export function FanChatPanel({ matchId }: { matchId: string }) {
  const { user, isAuthenticated } = useAuthStore();
  const {
    chatMessages, onlineFans, wsStatus, addChatMessage, replaceOptimisticChat, removeChatMessage,
  } = useMatchStore();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [chatMessages.length]);

  const sendMessage = async (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed || !user || sending) return;
    setError(null);
    setSending(true);

    const tempId = `opt-${Date.now()}`;
    addChatMessage({
      id: tempId,
      matchId,
      userId: user.id,
      userName: user.name,
      text: trimmed,
      moderationStatus: 'PENDING',
      createdAt: new Date().toISOString(),
      optimistic: true,
    });
    setText('');

    try {
      const saved = await api.sendChat(matchId, trimmed);
      replaceOptimisticChat(tempId, saved);
    } catch (err) {
      removeChatMessage(tempId);
      if (err instanceof ApiError && err.status === 422) {
        setError(`Blocked by AI Moderation (HTTP 422): ${err.message}`);
      } else if (err instanceof ApiError && err.status === 429) {
        setError(`Rate limit reached (HTTP 429): ${err.message}`);
      } else {
        setError(err instanceof ApiError ? err.message : 'Failed to send message.');
      }
      setText(trimmed);
    } finally {
      setSending(false);
    }
  };

  return (
    <Card className="p-4 sm:p-5 flex flex-col h-[540px]">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#9CAFC3]/12">
        <div>
          <h3 className="font-display text-base font-bold text-[#F8FAFC] flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-[#00B8FF]" />
            Live Fan Chat
          </h3>
          <p className="text-[11px] text-[#9CAFC3] flex items-center gap-1 mt-0.5">
            <ShieldCheck className="h-3 w-3 text-[#16D9A0]" />
            AI-moderated • Max 5 messages / 10s
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Badge variant="default" className="font-mono-num">
            <Users className="h-3 w-3 text-[#00B8FF]" /> {onlineFans}
          </Badge>
          <Badge variant={wsStatus === 'connected' ? 'green' : 'warning'}>
            {wsStatus === 'connected' ? 'Live' : wsStatus}
          </Badge>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto py-3 space-y-2.5 pr-1" aria-live="polite" aria-label="Chat messages">
        {chatMessages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[#9CAFC3] px-4">
            <MessageSquare className="h-8 w-8 text-[#9CAFC3]/30 mb-2" />
            <p className="font-medium text-[#F8FAFC]">Start the match banter</p>
            <p className="mt-0.5">Be respectful — abusive content is blocked before broadcast.</p>
          </div>
        ) : (
          chatMessages.map((msg) => {
            const mine = user?.id === msg.userId;
            return (
              <div key={msg.id} className={cn('flex items-start gap-2.5', mine && 'flex-row-reverse')}>
                <div className="h-7 w-7 rounded-lg bg-[#1B2940] border border-[#9CAFC3]/20 flex items-center justify-center text-[10px] font-bold text-[#16D9A0] shrink-0">
                  {getInitials(msg.userName)}
                </div>
                <div className={cn('max-w-[78%] space-y-0.5', mine && 'items-end flex flex-col')}>
                  <div className="flex items-center gap-2 text-[10px] text-[#9CAFC3]">
                    <span className="font-semibold text-[#F8FAFC]">{msg.userName}</span>
                    <span>{formatTimeShort(msg.createdAt)}</span>
                    {msg.optimistic && <span className="italic text-[#F5B942]">sending...</span>}
                  </div>
                  <div
                    className={cn(
                      'rounded-2xl px-3.5 py-2 text-xs leading-relaxed break-words',
                      mine
                        ? 'bg-[#16D9A0]/18 border border-[#16D9A0]/35 text-[#F8FAFC]'
                        : 'bg-[#0F1726] border border-[#9CAFC3]/14 text-[#E2E8F0]'
                    )}
                  >
                    {msg.text}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {error && (
        <div
          role="alert"
          aria-live="assertive"
          className="mb-2 flex items-start gap-2 rounded-xl border border-[#FF5268]/40 bg-[#FF5268]/12 px-3 py-2 text-xs text-[#FF5268]"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {isAuthenticated() ? (
        <div className="pt-2.5 border-t border-[#9CAFC3]/12 space-y-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {QUICK_CHEERS.map((cheer) => (
              <button
                key={cheer}
                type="button"
                disabled={sending}
                onClick={() => sendMessage(cheer)}
                className="shrink-0 rounded-full border border-[#00B8FF]/25 bg-[#00B8FF]/8 px-2.5 py-0.5 text-[10px] text-[#00B8FF] hover:bg-[#00B8FF]/18 transition-colors cursor-pointer disabled:opacity-50"
              >
                {cheer}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(text);
            }}
            className="flex items-center gap-2"
          >
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Say something about the match..."
              maxLength={500}
              aria-label="Chat message"
            />
            <Button type="submit" disabled={sending || !text.trim()} size="md" aria-label="Send message">
              <Send className="h-4 w-4" />
            </Button>
          </form>
          <div className="flex justify-end text-[10px] font-mono-num text-[#9CAFC3]/70">
            {text.length}/500
          </div>
        </div>
      ) : (
        <div className="pt-3 border-t border-[#9CAFC3]/12 flex items-center justify-between gap-2 text-xs text-[#9CAFC3]">
          <span>Sign in to join the live fan chat.</span>
          <Link to="/login"><Button size="sm">Login</Button></Link>
        </div>
      )}
    </Card>
  );
}
