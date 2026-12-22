import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Award, Bell, LogOut, Shield, Trophy, User as UserIcon } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/authStore';
import { requestWicketNotificationPermission } from '@/lib/pwa';
import { Button } from '@/components/ui/Button';
import { Badge, Card, Skeleton } from '@/components/ui/Primitives';
import { getInitials } from '@/lib/utils';

export function ProfilePage() {
  const { logout } = useAuthStore();
  const navigate = useNavigate();
  const [alertStatus, setAlertStatus] = useState<string | null>(null);

  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile-me'],
    queryFn: api.me,
  });

  const handleEnableWicketAlerts = async () => {
    const res = await requestWicketNotificationPermission();
    if (res === 'granted') {
      await api.subscribePush({ matchId: 'demo', wicketsEnabled: true });
      setAlertStatus('Wicket notifications enabled for the live demo match!');
    } else if (res === 'unsupported') {
      setAlertStatus('Browser notifications are not supported here, but in-app notifications are subscribed.');
      await api.subscribePush({ matchId: 'demo', wicketsEnabled: true });
    } else {
      setAlertStatus('Notification permission denied by browser.');
    }
  };

  if (isLoading || !profile) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-4">
        <Skeleton className="h-36" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
      <Card className="p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-[#16D9A0]/25 to-[#00B8FF]/25 border border-[#16D9A0]/40 flex items-center justify-center font-display text-xl font-bold text-[#16D9A0]">
            {getInitials(profile.user.name)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-2xl font-bold text-[#F8FAFC]">{profile.user.name}</h1>
              <Badge variant={profile.user.role === 'admin' ? 'ai' : 'green'}>
                {profile.user.role === 'admin' ? <Shield className="h-3 w-3" /> : <UserIcon className="h-3 w-3" />}
                {profile.user.role}
              </Badge>
            </div>
            <p className="text-sm text-[#9CAFC3]">{profile.user.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleEnableWicketAlerts}>
            <Bell className="h-4 w-4 text-[#A78BFA]" /> Wicket Alerts
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              logout();
              navigate('/');
            }}
          >
            <LogOut className="h-4 w-4" /> Logout
          </Button>
        </div>
      </Card>

      {alertStatus && (
        <div className="rounded-xl bg-[#A78BFA]/12 border border-[#A78BFA]/35 px-4 py-2.5 text-xs text-[#E2E8F0]">
          {alertStatus}
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Points', value: profile.totalPoints, color: 'text-[#16D9A0]' },
          { label: 'Exact Hits', value: profile.correctPredictions, color: 'text-[#00B8FF]' },
          { label: 'Accuracy', value: `${profile.accuracyPercent.toFixed(1)}%`, color: 'text-[#A78BFA]' },
          { label: 'Matches', value: profile.matchesParticipated, color: 'text-[#F5B942]' },
        ].map((s) => (
          <Card key={s.label} className="p-4 text-center">
            <div className={`font-mono-num text-2xl font-bold ${s.color}`}>{s.value}</div>
            <div className="text-[11px] uppercase tracking-wider text-[#9CAFC3] mt-1">{s.label}</div>
          </Card>
        ))}
      </div>

      {/* Achievements */}
      <Card className="p-5 space-y-3">
        <h2 className="font-display text-base font-bold text-[#F8FAFC] flex items-center gap-2">
          <Award className="h-4 w-4 text-[#F5B942]" /> Achievements
        </h2>
        {profile.achievements.length === 0 ? (
          <p className="text-xs text-[#9CAFC3]">Make your first over prediction to unlock achievements!</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {profile.achievements.map((a) => (
              <Badge key={a} variant="warning" className="py-1 px-3">{a}</Badge>
            ))}
          </div>
        )}
      </Card>

      {/* Prediction History */}
      <Card className="p-5 space-y-3">
        <h2 className="font-display text-base font-bold text-[#F8FAFC] flex items-center gap-2">
          <Trophy className="h-4 w-4 text-[#16D9A0]" /> Prediction History
        </h2>
        {profile.predictionHistory.length === 0 ? (
          <p className="text-xs text-[#9CAFC3]">No predictions submitted yet.</p>
        ) : (
          <div className="space-y-2">
            {profile.predictionHistory.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#0F1726] border border-[#9CAFC3]/12 px-4 py-2.5 text-xs">
                <div className="flex items-center gap-2.5">
                  <Badge variant="default">{p.matchId}</Badge>
                  <span className="font-mono-num text-[#F8FAFC]">Inn {p.innings} • Ov {p.over}</span>
                  <Badge variant="blue">{p.bucket}</Badge>
                  {p.actualRuns !== null && <span className="text-[#9CAFC3]">Actual: {p.actualRuns} ({p.actualBucket})</span>}
                </div>
                <Badge variant={p.points === 10 ? 'green' : p.points === 3 ? 'warning' : 'default'}>
                  {p.status === 'SCORED' ? `+${p.points} pts` : p.status}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
