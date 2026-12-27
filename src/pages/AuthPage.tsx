import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useApp } from '../context/AppContext';
import { ROLE_LABELS } from '../shared/rules';
import type { PublicUser, UserRole } from '../shared/types';
import { getDefaultWorkspacePath } from '../components/Layout';
import { Button, Card, Input, Label, Select } from '../components/ui/primitives';

interface DemoAccount {
  email: string;
  fullName: string;
  role: UserRole;
  institutionId?: string;
  mfaEnabled: boolean;
}

export function LoginPage() {
  const { loginSuccess, notify } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('priya.student@vansetu.demo');
  const [password, setPassword] = useState('VanSetu#2026');
  const [mfaCode, setMfaCode] = useState('');
  const [mfaStep, setMfaStep] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { data: demoData } = useQuery({
    queryKey: ['demo-accounts'],
    queryFn: () => apiRequest<{ accounts: DemoAccount[]; mfaDemoHint: string }>('/auth/demo-accounts'),
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiRequest<{
        mfaRequired?: boolean;
        message?: string;
        user?: PublicUser;
        token?: string;
      }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, mfaCode: mfaStep ? mfaCode : undefined }),
      });

      if (res.mfaRequired) {
        setMfaStep(true);
        setSubmitting(false);
        return;
      }

      if (res.user) {
        await loginSuccess(res.user, res.token);
        notify(`Signed in as ${res.user.fullName}`, 'success', ROLE_LABELS[res.user.role]);
        navigate(getDefaultWorkspacePath(res.user.role));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <Card className="lg:col-span-5 p-6 sm:p-8">
          <div className="flex items-center gap-2 text-[#0B5D46] dark:text-[#5EEAD4] text-sm font-medium mb-2">
            <KeyRound className="w-4 h-4" aria-hidden="true" />
            <span>VanSetu demo sign in</span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Sign in to your workspace</h1>
          <p className="mt-1.5 text-sm text-[#4B5D6B] dark:text-[#B0C2BE]">
            Sessions use signed HTTP-only cookies and server-verified roles. Official roles prompt a simulated MFA code (<span className="font-num font-semibold">246810</span>).
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <Label htmlFor="login-email">Email address</Label>
              <Input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setMfaStep(false);
                }}
                required
                autoComplete="username"
              />
            </div>
            <div>
              <Label htmlFor="login-password">Password</Label>
              <Input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>
            {mfaStep && (
              <div className="rounded-[12px] border border-[#F59E0B] bg-[#FEF6E4] dark:bg-[#2E220D] p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#8A4B00] dark:text-[#FCD34D]">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Official role MFA verification (demo code: 246810)</span>
                </div>
                <Label htmlFor="login-mfa" className="sr-only">
                  6-digit MFA code
                </Label>
                <Input
                  id="login-mfa"
                  inputMode="numeric"
                  placeholder="Enter 246810"
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  required
                />
              </div>
            )}

            {error && (
              <p role="alert" className="text-sm text-[#A61D1D] dark:text-[#FCA5A5]">
                {error}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? 'Signing in...' : mfaStep ? 'Verify MFA & sign in' : 'Sign in'}
            </Button>
          </form>

          <p className="mt-5 text-sm text-[#4B5D6B] dark:text-[#B0C2BE]">
            New fictional student test user?{' '}
            <Link to="/register" className="font-semibold text-[#0B5D46] dark:text-[#5EEAD4] hover:underline">
              Create account
            </Link>
          </p>
        </Card>

        <div className="lg:col-span-7 space-y-4">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight">
              Fictional test accounts (all 8 roles)
            </h2>
            <p className="mt-1 text-sm text-[#4B5D6B] dark:text-[#B0C2BE]">
              Click any row to populate its credentials. Shared local demo password:{' '}
              <code className="font-num font-semibold text-[#102A43] dark:text-[#F1F5F4]">VanSetu#2026</code>
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(demoData?.accounts || []).map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword('VanSetu#2026');
                  setMfaCode(acc.mfaEnabled ? '246810' : '');
                  setMfaStep(false);
                  setError(null);
                }}
                className={`text-left rounded-[14px] border p-4 transition-colors cursor-pointer ${
                  email === acc.email
                    ? 'border-[#0B5D46] bg-[#E6F2EE]/70 dark:border-[#34D399] dark:bg-[#14362D]'
                    : 'border-[#D9E2DF] dark:border-[#253D38] bg-white dark:bg-[#12221F] hover:border-[#0B5D46]'
                }`}
              >
                <p className="text-sm font-semibold text-[#102A43] dark:text-[#F1F5F4]">{acc.fullName}</p>
                <p className="text-xs font-medium text-[#0B5D46] dark:text-[#5EEAD4] mt-0.5">
                  {ROLE_LABELS[acc.role]}
                  {acc.mfaEnabled ? ' · MFA required' : ''}
                </p>
                <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE] mt-1 truncate">{acc.email}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { loginSuccess, notify } = useApp();
  const navigate = useNavigate();

  const { data: overview } = useQuery({
    queryKey: ['public-overview'],
    queryFn: () => apiRequest<{ institutions: { id: string; name: string; state: string }[] }>('/public/overview'),
  });

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [stateName, setStateName] = useState('Jharkhand');
  const [institutionId, setInstitutionId] = useState('inst-iitb');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ user: PublicUser; token?: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, password, state: stateName, institutionId }),
      });
      await loginSuccess(res.user, res.token);
      notify('Demo student account created', 'success');
      navigate('/app/student');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-12">
      <Card className="p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold tracking-tight">Register a demo student account</h1>
        <p className="mt-1.5 text-sm text-[#4B5D6B] dark:text-[#B0C2BE]">
          Use fictional details only. New accounts are always assigned the student role by the server.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <Label htmlFor="reg-name">Full name (fictional)</Label>
            <Input id="reg-name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="reg-email">Email address</Label>
            <Input id="reg-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="reg-password">Password (minimum 8 characters)</Label>
            <Input id="reg-password" type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="reg-state">Home state</Label>
            <Input id="reg-state" value={stateName} onChange={(e) => setStateName(e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="reg-inst">Institution</Label>
            <Select id="reg-inst" value={institutionId} onChange={(e) => setInstitutionId(e.target.value)}>
              {(overview?.institutions || [{ id: 'inst-iitb', name: 'IIT Bombay', state: 'Maharashtra' }]).map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.name} ({inst.state})
                </option>
              ))}
            </Select>
          </div>
          {error && (
            <p role="alert" className="text-sm text-[#A61D1D] dark:text-[#FCA5A5]">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Creating account...' : 'Create student account'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
