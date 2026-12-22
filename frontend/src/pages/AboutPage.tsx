import { CheckCircle2, Cpu, Database, Layers, Radio, ShieldCheck, Sparkles } from 'lucide-react';
import { Badge, Card } from '@/components/ui/Primitives';

export function AboutPage() {
  const stack = [
    { icon: Radio, title: 'Real-Time Engine', items: ['Spring WebSocket (/ws?matchId&since)', 'Synchronized replay + buffer drain', 'Strictly increasing DB sequence', 'Redis Pub/Sub horizontal fan-out'] },
    { icon: Sparkles, title: 'AI Intelligence', items: ['Google Gemini API abstraction', 'Non-blocking async ball commentary', 'Grounded Ask-the-Match pipeline', 'Deterministic + AI chat moderation'] },
    { icon: Database, title: 'Backend & Data', items: ['Java 21 & Spring Boot 3.5', 'PostgreSQL + Flyway migrations', 'Pessimistic sequence & lock control', 'JWT + BCrypt + RBAC'] },
    { icon: Cpu, title: 'Frontend Experience', items: ['React 19 + TypeScript + Vite', 'Tailwind CSS v4 dark broadcast UI', 'Zustand + TanStack Query + Recharts', 'PWA offline cached scorecard'] },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-3">
        <Badge variant="green">India AI Open • Round 2</Badge>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F8FAFC]">About KRIKBUZZ LIVE</h1>
        <p className="text-base text-[#9CAFC3] leading-relaxed max-w-3xl">
          KRIKBUZZ LIVE is a production-grade AI-powered cricket match centre combining zero-loss WebSocket delivery,
          grounded cricket intelligence, real-time fan predictions, and moderated community engagement.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {stack.map((s) => (
          <Card key={s.title} className="p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-[#0F1726] border border-[#9CAFC3]/15 flex items-center justify-center text-[#16D9A0]">
                <s.icon className="h-5 w-5" />
              </div>
              <h2 className="font-display text-base font-bold text-[#F8FAFC]">{s.title}</h2>
            </div>
            <ul className="space-y-1.5 text-xs text-[#9CAFC3]">
              {s.items.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#16D9A0] shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      <Card className="p-6 space-y-3 border-[#A78BFA]/25">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-[#A78BFA]" />
          <h2 className="font-display text-lg font-bold text-[#F8FAFC]">Scaling to 100,000+ Concurrent Fans</h2>
        </div>
        <p className="text-xs sm:text-sm text-[#9CAFC3] leading-relaxed">
          At 100k concurrent WebSocket connections, the primary bottlenecks are single-node JVM socket memory/file descriptors,
          broadcast CPU fan-out, and read traffic during match reconnect spikes. KRIKBUZZ LIVE addresses this via stateless
          horizontally scaled WebSocket gateways connected through Redis Pub/Sub (with origin-ID deduplication), distributed
          Redis rate-limiting windows, PostgreSQL read replicas for replay/leaderboard reads, and bounded async thread pools
          so slow LLM responses never stall delivery broadcasting.
        </p>
      </Card>

      <Card className="p-5 flex items-center gap-3 bg-[#101827]">
        <ShieldCheck className="h-6 w-6 text-[#16D9A0] shrink-0" />
        <p className="text-xs text-[#9CAFC3]">
          All statistics are computed from persistent database records. Predictions, locking, rate limiting, and moderation
          are strictly enforced server-side.
        </p>
      </Card>
    </div>
  );
}
