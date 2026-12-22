import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Ball } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getBallBadgeMeta(ball: Pick<Ball, 'isWicket' | 'extraType' | 'runsOffBat' | 'extras' | 'totalRuns'>) {
  if (ball.isWicket) {
    return { label: 'W', title: 'Wicket', className: 'bg-[#FF5268] text-white border-[#FF5268]/80 shadow-sm shadow-[#FF5268]/30' };
  }
  if (ball.extraType === 'WIDE') {
    return { label: ball.totalRuns > 1 ? `${ball.totalRuns}wd` : 'wd', title: 'Wide', className: 'bg-[#F5B942]/20 text-[#F5B942] border-[#F5B942]/40' };
  }
  if (ball.extraType === 'NO_BALL') {
    return { label: ball.totalRuns > 1 ? `${ball.totalRuns}nb` : 'nb', title: 'No Ball', className: 'bg-[#F5B942]/25 text-[#F5B942] border-[#F5B942]/50' };
  }
  if (ball.extraType === 'BYE') {
    return { label: `${ball.extras}b`, title: 'Bye', className: 'bg-[#00B8FF]/15 text-[#00B8FF] border-[#00B8FF]/35' };
  }
  if (ball.extraType === 'LEG_BYE') {
    return { label: `${ball.extras}lb`, title: 'Leg Bye', className: 'bg-[#00B8FF]/15 text-[#00B8FF] border-[#00B8FF]/35' };
  }
  if (ball.runsOffBat === 6) {
    return { label: '6', title: 'Six', className: 'bg-[#A78BFA] text-[#080D18] border-[#A78BFA] font-extrabold shadow-sm shadow-[#A78BFA]/30' };
  }
  if (ball.runsOffBat === 4) {
    return { label: '4', title: 'Four', className: 'bg-[#16D9A0] text-[#080D18] border-[#16D9A0] font-extrabold shadow-sm shadow-[#16D9A0]/30' };
  }
  if (ball.runsOffBat === 0) {
    return { label: '•', title: 'Dot Ball', className: 'bg-[#1B2940] text-[#9CAFC3] border-[#9CAFC3]/20' };
  }
  return { label: String(ball.runsOffBat), title: `${ball.runsOffBat} Run${ball.runsOffBat > 1 ? 's' : ''}`, className: 'bg-[#00B8FF]/20 text-[#F8FAFC] border-[#00B8FF]/40' };
}

export function getTeamAccent(code: string): string {
  switch (code?.toUpperCase()) {
    case 'IND': return 'from-[#00B8FF]/25 to-[#16D9A0]/20 text-[#00B8FF] border-[#00B8FF]/35';
    case 'AUS': return 'from-[#F5B942]/25 to-[#16D9A0]/15 text-[#F5B942] border-[#F5B942]/35';
    case 'ENG': return 'from-[#FF5268]/20 to-[#00B8FF]/20 text-[#FF5268] border-[#FF5268]/35';
    case 'SA':  return 'from-[#16D9A0]/25 to-[#F5B942]/15 text-[#16D9A0] border-[#16D9A0]/35';
    case 'NZ':  return 'from-[#9CAFC3]/25 to-[#1B2940] text-[#F8FAFC] border-[#9CAFC3]/40';
    case 'PAK': return 'from-[#16D9A0]/25 to-[#080D18] text-[#16D9A0] border-[#16D9A0]/40';
    default:    return 'from-[#A78BFA]/25 to-[#00B8FF]/20 text-[#A78BFA] border-[#A78BFA]/35';
  }
}

export function formatTimeShort(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function getInitials(name: string): string {
  return (name || 'F')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}
