import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';
import {
  UserPlus,
  Building2,
  Globe2,
  Layers,
  Briefcase,
  Check,
  Eye,
  EyeOff,
  AlertCircle,
  Lock,
} from 'lucide-react';
import { BrandLogo } from '../../components/common/BrandLogo';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('buyer');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const roleOptions: { id: UserRole; title: string; desc: string; icon: any }[] = [
    {
      id: 'buyer',
      title: 'Buyer / Importer / Buying House',
      desc: 'Source verified factories, compare specifications & publish RFQs.',
      icon: Globe2,
    },
    {
      id: 'supplier',
      title: 'Supplier / Service Provider',
      desc: 'Promote fabric, yarn, buttons, zippers, machinery & testing services.',
      icon: Layers,
    },
    {
      id: 'professional',
      title: 'RMG Professional / Job Seeker',
      desc: 'Browse garment careers and submit job applications to factories.',
      icon: Briefcase,
    },
  ];

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter them.');
      return;
    }

    if (!agreedTerms) {
      setError('Please accept the platform terms to create your account.');
      return;
    }

    setLoading(true);
    const result = await register({
      fullName,
      email,
      role,
      companyName,
      phone,
      password,
    });
    setLoading(false);

    if (!result.ok) {
      setError(result.error || 'Unable to create account.');
      return;
    }

    if (role === 'factory') navigate('/factories/register');
    else if (role === 'buyer') navigate('/dashboard/buyer');
    else if (role === 'supplier') navigate('/suppliers/register');
    else navigate('/jobs');
  };

  return (
    <div className="bg-surface-muted min-h-screen py-16 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="max-w-2xl w-full space-y-8">
        <div className="text-center">
          <div className="mb-4 inline-block">
            <BrandLogo size="lg" theme="light" />
          </div>
          <h1 className="text-2xl font-extrabold text-gray-900">
            Create Your LinkRMG Account
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Select your supply-chain role and set up your account credentials in seconds.
          </p>
        </div>

        <form
          onSubmit={handleRegister}
          className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-sm space-y-6 text-xs"
        >
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span className="font-medium leading-relaxed">{error}</span>
            </div>
          )}

          {/* Factory & Supplier Registration Redirect Banners */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              to="/factories/register"
              className="p-4 rounded-2xl border-2 border-emerald-200 bg-emerald-50/70 hover:border-rmg-800 hover:bg-emerald-50 transition-all flex flex-col justify-between gap-3 group"
            >
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-rmg-900 text-lime-accent shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-extrabold text-gray-900 text-xs">
                    Garment Factory Owner?
                  </div>
                  <p className="text-[11px] text-gray-600 mt-0.5">
                    Launch the 7-step Factory Registration wizard.
                  </p>
                </div>
              </div>
              <span className="self-start px-3 py-1.5 rounded-xl bg-rmg-900 text-white font-bold text-[11px] group-hover:bg-rmg-800">
                Factory Registration →
              </span>
            </Link>

            <Link
              to="/suppliers/register"
              className="p-4 rounded-2xl border-2 border-teal-200 bg-teal-50/60 hover:border-emerald-600 hover:bg-emerald-50 transition-all flex flex-col justify-between gap-3 group"
            >
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-600 text-white shrink-0">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-extrabold text-gray-900 text-xs">
                    RMG Supplier / Mill Partner?
                  </div>
                  <p className="text-[11px] text-gray-600 mt-0.5">
                    Complete our premium 9-step Supplier Onboarding form.
                  </p>
                </div>
              </div>
              <span className="self-start px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold text-[11px] group-hover:bg-emerald-700">
                Supplier Registration →
              </span>
            </Link>
          </div>

          {/* Role Selection Grid */}
          <div>
            <label className="block font-bold text-gray-700 uppercase tracking-wider mb-2">
              Select Your Account Role
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {roleOptions.map((opt) => {
                const Icon = opt.icon;
                const isSelected = role === opt.id;
                return (
                  <button
                    type="button"
                    key={opt.id}
                    onClick={() => setRole(opt.id)}
                    className={`p-3.5 rounded-2xl border-2 text-left transition-all flex items-start gap-3 ${
                      isSelected
                        ? 'border-rmg-800 bg-rmg-50/60 shadow-sm'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div
                      className={`p-2 rounded-xl shrink-0 ${
                        isSelected ? 'bg-rmg-800 text-white' : 'bg-surface-muted text-gray-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-gray-900 text-xs flex items-center justify-between gap-1">
                        <span>{opt.title}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-rmg-800 shrink-0" />}
                      </div>
                      <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">{opt.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Account & Business Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Zahid Rahman"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                {role === 'professional' ? 'Current Title / Organization (Optional)' : 'Company / Factory Name'}
              </label>
              <input
                type="text"
                required={role !== 'professional'}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder={
                  role === 'professional'
                    ? 'e.g. Senior Apparel Merchandiser'
                    : 'e.g. BlueCraft Denim Mills Ltd.'
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Phone Number / WhatsApp
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+880 1819-000000"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-3.5 h-3.5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-3.5 h-3.5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <label className="flex items-start gap-2.5 cursor-pointer select-none text-[11px] text-gray-600">
            <input
              type="checkbox"
              checked={agreedTerms}
              onChange={(e) => setAgreedTerms(e.target.checked)}
              className="mt-0.5 rounded border-gray-300 text-rmg-800 focus:ring-rmg-800"
            />
            <span>
              I confirm the details provided are accurate and agree to LinkRMG's B2B verification and platform usage guidelines.
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-rmg-900 hover:bg-rmg-800 disabled:opacity-60 text-white font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-2 shadow-sm"
          >
            <UserPlus className="w-4 h-4 text-lime-accent" />
            <span>{loading ? 'Creating Account...' : 'Create Account & Open Portal'}</span>
          </button>

          <div className="text-center pt-2 text-xs text-gray-500">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-rmg-800 hover:underline">
              Sign In
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};
