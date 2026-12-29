import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';
import { isStaffRole } from '../../lib/rbac';
import { LogIn, Sparkles, Building2, Globe2, Layers, Briefcase, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../../components/common/BrandLogo';

export const LoginPage: React.FC = () => {
  const { login, verifyMfaLogin, switchRole } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaChallengeToken, setMfaChallengeToken] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const demoAccounts: { role: UserRole; name: string; email: string; company: string; icon: any; path: string }[] = [
    {
      role: 'buyer',
      name: 'Sophie Miller',
      email: 'sophie.miller@nordicapparel.eu',
      company: 'Nordic Apparel Sourcing S.A.',
      icon: Globe2,
      path: '/dashboard/buyer'
    },
    {
      role: 'factory',
      name: 'Zahid Rahman',
      email: 'zahid@greenthread.com.bd',
      company: 'GreenThread Apparel Ltd.',
      icon: Building2,
      path: '/dashboard/factory'
    },
    {
      role: 'supplier',
      name: 'Alamgir Chowdhury',
      email: 'alamgir@bengalzippers.com',
      company: 'Bengal Fasteners & Accessories Ltd.',
      icon: Layers,
      path: '/dashboard/supplier'
    },
    {
      role: 'professional',
      name: 'Tanvir Ahmed',
      email: 'tanvir.merchandiser@gmail.com',
      company: 'Senior RMG Merchandiser',
      icon: Briefcase,
      path: '/jobs'
    }
  ];

  const redirectByRole = (userRole?: UserRole) => {
    if (isStaffRole(userRole)) {
      navigate('/admin');
    } else if (userRole === 'factory') {
      navigate('/dashboard/factory');
    } else if (userRole === 'supplier') {
      navigate('/dashboard/supplier');
    } else if (userRole === 'buyer') {
      navigate('/dashboard/buyer');
    } else {
      navigate('/');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (result.mfaRequired && result.mfaChallengeToken) {
      setMfaChallengeToken(result.mfaChallengeToken);
      return;
    }
    if (!result.ok) {
      setError(result.error || 'Unable to sign in.');
      return;
    }
    redirectByRole(result.user?.role);
  };

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaChallengeToken) return;
    setError(null);
    setLoading(true);
    const result = await verifyMfaLogin(mfaChallengeToken, mfaCode);
    setLoading(false);
    if (!result.ok) {
      setError(result.error || 'Invalid 2FA code.');
      return;
    }
    setMfaChallengeToken(null);
    setMfaCode('');
    redirectByRole(result.user?.role);
  };

  const handleDemoSelect = (account: typeof demoAccounts[0]) => {
    switchRole(account.role);
    navigate(account.path);
  };

  return (
    <div className="bg-surface-muted min-h-screen py-16 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="max-w-md w-full space-y-8">
        
        {/* Brand header */}
        <div className="text-center">
          <div className="mb-4 inline-block">
            <BrandLogo size="lg" theme="light" />
          </div>
          <h2 className="text-2xl font-extrabold text-gray-900">
            Sign In to LinkRMG Ecosystem
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Access your B2B sourcing portal, factory capabilities, or admin desk.
          </p>
        </div>

        {/* Demo Quick Persona Bar */}
        <div className="bg-white p-5 rounded-3xl border border-gray-200 shadow-sm space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-rmg-800 uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-lime-accent fill-lime-accent" />
            <span>1-Click Test Persona Login</span>
          </div>
          <p className="text-[11px] text-gray-500">
            Click any role to test full permissions immediately without typing credentials:
          </p>

          <div className="space-y-2">
            {demoAccounts.map(acc => {
              const Icon = acc.icon;
              return (
                <button
                  key={acc.role}
                  onClick={() => handleDemoSelect(acc)}
                  className="w-full p-2.5 rounded-xl border border-gray-200/80 hover:border-rmg-700 hover:bg-rmg-50/50 text-left transition-all flex items-center justify-between text-xs group"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-surface-muted flex items-center justify-center text-rmg-800 group-hover:bg-rmg-100">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <strong className="text-gray-900 block font-bold">{acc.name}</strong>
                      <span className="text-[10px] text-gray-500">{acc.company} ({acc.role.toUpperCase()})</span>
                    </div>
                  </div>
                  <span className="text-rmg-800 font-bold group-hover:translate-x-1 transition-transform">
                    →
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Standard Email Login Form or 2FA Step */}
        {mfaChallengeToken ? (
          <form onSubmit={handleVerifyMfa} className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-sm space-y-4 text-xs">
            <div className="flex items-center gap-2 text-rmg-900 font-bold text-sm">
              <ShieldCheck className="w-5 h-5 text-emerald-700" />
              <span>Two-Factor Authentication Required</span>
            </div>
            <p className="text-gray-600">
              Enter the 6-digit code from your authenticator app or an 8-character recovery code for <strong>{email}</strong>.
            </p>
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                {error}
              </div>
            )}
            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                2FA Code / Backup Code
              </label>
              <input
                type="text"
                required
                autoFocus
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                placeholder="123456 or ABCD-EF12"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm font-mono tracking-widest focus:ring-2 focus:ring-rmg-800"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setMfaChallengeToken(null);
                  setMfaCode('');
                  setError(null);
                }}
                className="px-4 py-3 rounded-xl border border-gray-200 text-gray-700 font-bold"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-3 bg-rmg-900 hover:bg-rmg-800 text-white font-bold rounded-xl transition-colors"
              >
                {loading ? 'Verifying...' : 'Verify & Sign In'}
              </button>
            </div>
          </form>
        ) : (
        <form onSubmit={handleLogin} className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-sm space-y-4 text-xs">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
              Work Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="e.g. buyer@company.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-rmg-900 hover:bg-rmg-800 text-white font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-2 shadow-sm"
          >
            <LogIn className="w-4 h-4" />
            <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
          </button>

          <div className="text-center pt-2 text-xs text-gray-500">
            Don't have an account?{' '}
            <Link to="/signup" className="font-bold text-rmg-800 hover:underline">
              Create an account
            </Link>
          </div>
        </form>
        )}

      </div>
    </div>
  );
};
