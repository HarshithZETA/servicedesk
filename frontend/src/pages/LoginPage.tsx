import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Shield, Lock, Mail, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../api/client';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const sessionExpired = searchParams.get('expired') === 'true';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid credentials'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50">
      {/* Left Enterprise Brand Panel */}
      <div className="hidden lg:flex flex-col justify-between bg-navy-900 text-white p-12 border-r border-navy-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center font-bold text-lg">
            ND
          </div>
          <div>
            <p className="font-bold text-lg tracking-tight">NexDesk</p>
            <p className="text-xs text-slate-400">Enterprise IT Service Management</p>
          </div>
        </div>

        <div className="max-w-md space-y-6">
          <h1 className="text-3xl font-bold leading-tight tracking-tight">
            Unified Incident, Problem, Change &amp; SLA Operations.
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Built for enterprise IT teams to triage outages, fulfill service catalog requests, govern production
            changes, and maintain verifiable SLA compliance with full audit traceability.
          </p>
          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="rounded-lg bg-navy-800/80 border border-navy-700 p-4">
              <p className="text-xs font-semibold text-brand-100">Role-Based Security</p>
              <p className="text-xs text-slate-400 mt-1">Server-enforced RBAC &amp; object-level IDOR protection</p>
            </div>
            <div className="rounded-lg bg-navy-800/80 border border-navy-700 p-4">
              <p className="text-xs font-semibold text-brand-100">Real-Time SLA Engine</p>
              <p className="text-xs text-slate-400 mt-1">Automated priority deadlines &amp; breach detection</p>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500">NexDesk ITSM Platform v1.0 &middot; Secured by Spring Security &amp; JWT</p>
      </div>

      {/* Right Sign-In Form */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2.5 mb-8">
            <div className="w-9 h-9 rounded-lg bg-brand-600 text-white font-bold flex items-center justify-center">ND</div>
            <span className="font-bold text-lg text-slate-900">NexDesk ITSM</span>
          </div>

          <div className="card p-8">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-slate-900">Sign in to your workspace</h2>
              <p className="text-sm text-slate-500 mt-1">Enter your corporate credentials to continue.</p>
            </div>

            {sessionExpired && (
              <div className="mb-4 rounded-lg bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Your session expired. Please sign in again.</span>
              </div>
            )}

            {error && (
              <div className="mb-4 rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className="label-text">Work Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@nexdesk.io"
                    className="input-field pl-9"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="label-text">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input-field pl-9"
                  />
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
                {submitting ? 'Authenticating...' : 'Sign In'}
              </button>
            </form>

            {/* Dev Seed Quick-Fill */}
            <div className="mt-6 pt-5 border-t border-slate-100">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-2.5">
                <Shield className="w-3.5 h-3.5" />
                Development Seed Accounts
              </p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo('admin@nexdesk.io', 'Admin@123')}
                  className="px-2.5 py-2 rounded-lg border border-slate-200 hover:border-brand-600 hover:bg-brand-50 text-xs font-medium text-slate-700 transition-colors"
                >
                  Admin
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('sarah.chen@nexdesk.io', 'Employee@123')}
                  className="px-2.5 py-2 rounded-lg border border-slate-200 hover:border-brand-600 hover:bg-brand-50 text-xs font-medium text-slate-700 transition-colors"
                >
                  Employee
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('alex.rivera@nexdesk.io', 'User@123')}
                  className="px-2.5 py-2 rounded-lg border border-slate-200 hover:border-brand-600 hover:bg-brand-50 text-xs font-medium text-slate-700 transition-colors"
                >
                  User
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
