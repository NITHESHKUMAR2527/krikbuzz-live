import React from 'react';
import { cn } from '@/lib/utils';

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-2xl bg-[#141F30] border border-[#9CAFC3]/14 shadow-lg shadow-black/20',
        className
      )}
      {...props}
    />
  );
}

export function Badge({
  className,
  variant = 'default',
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  variant?: 'default' | 'live' | 'green' | 'blue' | 'ai' | 'danger' | 'warning';
}) {
  const variants: Record<string, string> = {
    default: 'bg-[#1B2940] text-[#9CAFC3] border-[#9CAFC3]/20',
    live: 'bg-[#FF5268]/15 text-[#FF5268] border-[#FF5268]/40',
    green: 'bg-[#16D9A0]/15 text-[#16D9A0] border-[#16D9A0]/35',
    blue: 'bg-[#00B8FF]/15 text-[#00B8FF] border-[#00B8FF]/35',
    ai: 'bg-[#A78BFA]/15 text-[#A78BFA] border-[#A78BFA]/35',
    danger: 'bg-[#FF5268]/15 text-[#FF5268] border-[#FF5268]/35',
    warning: 'bg-[#F5B942]/15 text-[#F5B942] border-[#F5B942]/35',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide',
        variants[variant],
        className
      )}
      {...props}
    />
  );
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'w-full h-10 rounded-xl bg-[#0F1726] border border-[#9CAFC3]/20 px-3.5 text-sm text-[#F8FAFC] placeholder:text-[#9CAFC3]/50 focus:outline-none focus:border-[#16D9A0] focus:ring-2 focus:ring-[#16D9A0]/20 transition-all',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-[#1B2940]/80', className)} />;
}
