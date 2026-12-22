import React from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'ai';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', ...props }, ref) => {
    const variants: Record<string, string> = {
      primary: 'bg-[#16D9A0] text-[#080D18] hover:bg-[#14c390] font-semibold shadow-sm shadow-[#16D9A0]/20',
      secondary: 'bg-[#1B2940] text-[#F8FAFC] hover:bg-[#243654] border border-[#9CAFC3]/15',
      outline: 'border border-[#9CAFC3]/25 bg-transparent text-[#F8FAFC] hover:bg-[#1B2940]/70 hover:border-[#9CAFC3]/40',
      ghost: 'bg-transparent text-[#9CAFC3] hover:text-[#F8FAFC] hover:bg-[#1B2940]/60',
      danger: 'bg-[#FF5268] text-white hover:bg-[#e84358] font-semibold',
      ai: 'bg-[#A78BFA] text-[#080D18] hover:bg-[#9676f8] font-semibold shadow-sm shadow-[#A78BFA]/20',
    };
    const sizes: Record<string, string> = {
      sm: 'h-8 px-3 text-xs rounded-lg',
      md: 'h-10 px-4 text-sm rounded-xl',
      lg: 'h-12 px-6 text-base rounded-xl',
      icon: 'h-9 w-9 rounded-lg',
    };
    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16D9A0]/70',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
