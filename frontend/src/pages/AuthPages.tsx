import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Zap, AlertCircle } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuthStore } from '@/lib/authStore';
import { Button } from '@/components/ui/Button';
import { Card, Input } from '@/components/ui/Primitives';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const signupSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [showPw, setShowPw] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: z.infer<typeof loginSchema>) => {
    setServerError(null);
    try {
      const res = await api.login(values);
      setAuth(res.token, res.user);
      const from = (location.state as any)?.from || '/match/demo';
      navigate(from, { replace: true });
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : 'Login failed. Please try again.');
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:py-20">
      <Card className="p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto h-11 w-11 rounded-2xl bg-gradient-to-br from-[#16D9A0] to-[#00B8FF] flex items-center justify-center text-[#080D18]">
            <Zap className="h-6 w-6 fill-current" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#F8FAFC]">Welcome back</h1>
          <p className="text-xs text-[#9CAFC3]">Sign in to predict overs, chat live, and climb the leaderboard.</p>
        </div>

        {serverError && (
          <div className="flex items-center gap-2 rounded-xl border border-[#FF5268]/40 bg-[#FF5268]/12 px-3 py-2.5 text-xs text-[#FF5268]">
            <AlertCircle className="h-4 w-4 shrink-0" /> {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#9CAFC3]" htmlFor="login-email">Email</label>
            <Input id="login-email" type="email" placeholder="fan@example.com" {...register('email')} />
            {errors.email && <p className="text-[11px] text-[#FF5268]">{errors.email.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#9CAFC3]" htmlFor="login-password">Password</label>
            <div className="relative">
              <Input
                id="login-password"
                type={showPw ? 'text' : 'password'}
                placeholder="••••••••"
                className="pr-10"
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9CAFC3] hover:text-white"
                aria-label={showPw ? 'Hide password' : 'Show password'}
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p className="text-[11px] text-[#FF5268]">{errors.password.message}</p>}
          </div>

          <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        <p className="text-center text-xs text-[#9CAFC3]">
          New to KRIKBUZZ LIVE?{' '}
          <Link to="/signup" className="text-[#16D9A0] font-semibold hover:underline">Create an account</Link>
        </p>
      </Card>
    </div>
  );
}

export function SignupPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [showPw, setShowPw] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof signupSchema>>({
    resolver: zodResolver(signupSchema),
  });

  const onSubmit = async (values: z.infer<typeof signupSchema>) => {
    setServerError(null);
    try {
      const res = await api.signup(values);
      setAuth(res.token, res.user);
      navigate('/match/demo', { replace: true });
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : 'Signup failed. Please try again.');
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:py-20">
      <Card className="p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto h-11 w-11 rounded-2xl bg-gradient-to-br from-[#16D9A0] to-[#00B8FF] flex items-center justify-center text-[#080D18]">
            <Zap className="h-6 w-6 fill-current" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#F8FAFC]">Join KRIKBUZZ LIVE</h1>
          <p className="text-xs text-[#9CAFC3]">Every Ball. Every Fan. Every Insight.</p>
        </div>

        {serverError && (
          <div className="flex items-center gap-2 rounded-xl border border-[#FF5268]/40 bg-[#FF5268]/12 px-3 py-2.5 text-xs text-[#FF5268]">
            <AlertCircle className="h-4 w-4 shrink-0" /> {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#9CAFC3]" htmlFor="signup-name">Full Name</label>
            <Input id="signup-name" type="text" placeholder="Cricket Fan" {...register('name')} />
            {errors.name && <p className="text-[11px] text-[#FF5268]">{errors.name.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#9CAFC3]" htmlFor="signup-email">Email</label>
            <Input id="signup-email" type="email" placeholder="fan@example.com" {...register('email')} />
            {errors.email && <p className="text-[11px] text-[#FF5268]">{errors.email.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#9CAFC3]" htmlFor="signup-password">Password</label>
            <div className="relative">
              <Input
                id="signup-password"
                type={showPw ? 'text' : 'password'}
                placeholder="At least 6 characters"
                className="pr-10"
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9CAFC3] hover:text-white"
                aria-label={showPw ? 'Hide password' : 'Show password'}
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p className="text-[11px] text-[#FF5268]">{errors.password.message}</p>}
          </div>

          <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account...' : 'Create Fan Account'}
          </Button>
        </form>

        <p className="text-center text-xs text-[#9CAFC3]">
          Already have an account?{' '}
          <Link to="/login" className="text-[#16D9A0] font-semibold hover:underline">Sign In</Link>
        </p>
      </Card>
    </div>
  );
}
