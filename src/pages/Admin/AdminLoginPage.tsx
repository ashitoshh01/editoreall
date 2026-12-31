import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Loader2, Lock } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useAuth } from '@/features/auth/AuthContext';

export function AdminLoginPage() {
  const { isAdmin, loading, authConfigured, signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await signIn(email, password);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Sign in failed. Verify your administrator email and password.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FDF8F4] px-4 py-12 text-[#080808]">
      <div className="w-full max-w-md border border-[#080808]/15 bg-white p-7 sm:p-9">
        <BrandLogo />
        <div className="mt-6 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[#FE2806]">
          <Lock className="h-3.5 w-3.5" />
          <span>Private Admin Portal</span>
        </div>
        <h1 className="mt-1.5 text-2xl font-medium tracking-[-0.03em]">Sign in</h1>
        <p className="mt-1.5 text-xs text-[#6E6A66]">
          Manage incoming enquiries, pending client edits, comments, and completed projects.
        </p>

        {!authConfigured && (
          <div className="mt-4 border-l-2 border-[#FE2806] bg-[#FE2806]/8 p-3 text-xs text-[#080808]">
            Set <code className="font-mono">ADMIN_EMAIL</code> and{' '}
            <code className="font-mono">ADMIN_PASSWORD</code> in Vercel Environment Variables to
            enable sign in.
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 border-l-2 border-[#FE2806] bg-[#FE2806]/8 p-3 text-sm text-[#080808]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs font-semibold uppercase tracking-[0.06em] mb-1.5"
            >
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-[#080808]/20 focus:border-[#080808] focus:outline-none px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold uppercase tracking-[0.06em] mb-1.5"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-[#080808]/20 focus:border-[#080808] focus:outline-none px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 bg-[#080808] hover:bg-[#FE2806] disabled:opacity-60 text-white py-3 text-sm font-medium transition-colors cursor-pointer"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
