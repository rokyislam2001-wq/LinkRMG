import React, { createContext, useContext, useState, useEffect } from 'react';
import { AccountStatus, AdminPermission, AuditLog, UserProfile, UserRole } from '../types';
import { StorageRepository } from '../lib/storage';
import {
  ApiClient,
  CURRENT_USER_KEY,
  clearLegacySession,
  getAuthToken,
  setAuthToken,
} from '../lib/api';
import { isStaffRole, OWNER_EMAIL, SECONDARY_ADMIN_EMAIL } from '../lib/rbac';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export interface AuthResult {
  ok: boolean;
  user?: UserProfile;
  mfaRequired?: boolean;
  mfaChallengeToken?: string;
  email?: string;
  error?: string;
}

const DESIGNATED_STAFF_EMAILS = new Set([OWNER_EMAIL, SECONDARY_ADMIN_EMAIL]);

export interface RegisterPayload extends Partial<UserProfile> {
  password?: string;
}

export interface UpdateProfileResult extends AuthResult {
  auditLog?: AuditLog | null;
}

interface AuthContextType {
  currentUser: UserProfile | null;
  profiles: UserProfile[];
  role: UserRole;
  isAuthenticated: boolean;
  login: (email: string, password?: string) => Promise<AuthResult>;
  verifyMfaLogin: (mfaChallengeToken: string, code: string) => Promise<AuthResult>;
  register: (profileData: RegisterPayload) => Promise<AuthResult>;
  logout: () => void;
  refreshSession: () => Promise<void>;
  switchRole: (role: UserRole) => void;
  updateUserProfile: (
    profileId: string,
    updates: { role?: UserRole; accountStatus?: AccountStatus; permissions?: AdminPermission[] }
  ) => Promise<UpdateProfileResult>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profiles, setProfiles] = useState<UserProfile[]>(() => StorageRepository.getProfiles());
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    try {
      clearLegacySession();
      const saved = localStorage.getItem(CURRENT_USER_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as UserProfile;
        if (parsed?.id === 'user-admin-1' || parsed?.email?.toLowerCase() === 'admin@linkrmg.com') {
          localStorage.removeItem(CURRENT_USER_KEY);
          setAuthToken(undefined);
          return null;
        }
        // Staff roles MUST hold a valid signed session token
        if (isStaffRole(parsed?.role) && !getAuthToken()) {
          localStorage.removeItem(CURRENT_USER_KEY);
          return null;
        }
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  });

  const refreshSession = async () => {
    const token = getAuthToken();
    if (token) {
      try {
        const { user } = await ApiClient.getMe();
        setCurrentUser(user);
      } catch (err: any) {
        if (err?.status === 401 || err?.status === 403) {
          setAuthToken(undefined);
          setCurrentUser(null);
        }
      }
    }
    try {
      const dbProfiles = await ApiClient.getProfiles();
      if (dbProfiles.length > 0) {
        const cleaned = dbProfiles.filter(
          (p) => p.id !== 'user-admin-1' && p.email.toLowerCase() !== 'admin@linkrmg.com'
        );
        setProfiles(cleaned);
        StorageRepository.saveProfiles(cleaned);
      }
    } catch {
      // Offline / Vite-only fallback uses localStorage cache
    }
  };

  useEffect(() => {
    let active = true;
    const token = getAuthToken();
    if (token) {
      ApiClient.getMe()
        .then(({ user }) => {
          if (active) setCurrentUser(user);
        })
        .catch((err: any) => {
          if (active && (err?.status === 401 || err?.status === 403)) {
            setAuthToken(undefined);
            setCurrentUser(null);
          }
        });
    }

    ApiClient.getProfiles()
      .then((dbProfiles) => {
        if (!active || dbProfiles.length === 0) return;
        const cleaned = dbProfiles.filter(
          (p) => p.id !== 'user-admin-1' && p.email.toLowerCase() !== 'admin@linkrmg.com'
        );
        setProfiles(cleaned);
        StorageRepository.saveProfiles(cleaned);
        setCurrentUser((prev) => {
          if (!prev) return null;
          if (prev.id === 'user-admin-1' || prev.email.toLowerCase() === 'admin@linkrmg.com') {
            return null;
          }
          const matched = cleaned.find((p) => p.id === prev.id || p.email === prev.email);
          return matched ? { ...prev, ...matched } : prev;
        });
      })
      .catch(() => {
        // Offline / Vite-only fallback uses localStorage cache
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(currentUser));
    } else {
      localStorage.removeItem(CURRENT_USER_KEY);
    }
  }, [currentUser]);

  const login = async (email: string, password?: string): Promise<AuthResult> => {
    const normalizedEmail = email.trim().toLowerCase();
    try {
      const response = await ApiClient.login({ email: normalizedEmail, password });
      if ('mfaRequired' in response && response.mfaRequired) {
        return {
          ok: false,
          mfaRequired: true,
          mfaChallengeToken: response.mfaChallengeToken,
          email: response.email,
        };
      }
      const { token, ...user } = response as UserProfile & { token?: string };
      if (token) setAuthToken(token);
      const updated = [...profiles.filter((p) => p.id !== user.id), user];
      setProfiles(updated);
      StorageRepository.saveProfiles(updated);
      setCurrentUser(user);
      return { ok: true, user };
    } catch (err: any) {
      if (typeof err?.status === 'number') {
        return { ok: false, error: err.message || 'Invalid email or password.' };
      }

      if (isSupabaseConfigured) {
        if (!password) {
          return { ok: false, error: 'Password is required to sign in.' };
        }
        const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (authErr || !authData.user) {
          return { ok: false, error: authErr?.message || 'Invalid email or password.' };
        }
        const { data: profRow } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', authData.user.id)
          .maybeSingle();

        const resolvedRole: UserRole =
          normalizedEmail === OWNER_EMAIL
            ? 'super_admin'
            : normalizedEmail === SECONDARY_ADMIN_EMAIL
              ? ((profRow?.role as UserRole) || 'admin')
              : ((profRow?.role as UserRole) || 'buyer');

        const sbUser: UserProfile = {
          id: authData.user.id,
          email: normalizedEmail,
          fullName:
            profRow?.full_name ||
            (authData.user.user_metadata?.full_name as string) ||
            normalizedEmail.split('@')[0],
          role: resolvedRole,
          isOwner: normalizedEmail === OWNER_EMAIL,
          permissions: Array.isArray(profRow?.permissions) ? profRow.permissions : undefined,
          companyName: profRow?.company_name ?? undefined,
          phone: profRow?.phone ?? undefined,
          country: profRow?.country ?? undefined,
          accountStatus: (profRow?.account_status as AccountStatus) || 'active',
          avatarUrl: profRow?.avatar_url ?? undefined,
          createdAt: profRow?.created_at || authData.user.created_at || new Date().toISOString(),
        };
        if (sbUser.accountStatus === 'suspended') {
          await supabase.auth.signOut().catch(() => {});
          return { ok: false, error: 'Your account has been suspended by an administrator.' };
        }
        const updated = [...profiles.filter((p) => p.id !== sbUser.id && p.email.toLowerCase() !== normalizedEmail), sbUser];
        setProfiles(updated);
        StorageRepository.saveProfiles(updated);
        setCurrentUser(sbUser);
        return { ok: true, user: sbUser };
      }

      // Network / offline fallback (never permits unauthenticated staff login)
      const cached = StorageRepository.getProfiles();
      const found = cached.find((p) => p.email.toLowerCase() === normalizedEmail);
      if (found) {
        if (isStaffRole(found.role) || DESIGNATED_STAFF_EMAILS.has(normalizedEmail)) {
          return {
            ok: false,
            error:
              'Administrator sign-in requires the LinkRMG backend server (npm run dev / npm run server) or Supabase Auth to verify your password.',
          };
        }
        if (found.accountStatus === 'suspended') {
          return { ok: false, error: 'Your account has been suspended by an administrator.' };
        }
        setCurrentUser(found);
        return { ok: true, user: found };
      }
      return { ok: false, error: 'No account found for that email. Please sign up first.' };
    }
  };

  const verifyMfaLogin = async (mfaChallengeToken: string, code: string): Promise<AuthResult> => {
    try {
      const { token, ...user } = await ApiClient.verifyMfaLogin({ mfaChallengeToken, code });
      if (token) setAuthToken(token);
      const updated = [...profiles.filter((p) => p.id !== user.id), user];
      setProfiles(updated);
      StorageRepository.saveProfiles(updated);
      setCurrentUser(user);
      return { ok: true, user };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Invalid 2FA verification code.' };
    }
  };

  const register = async (profileData: RegisterPayload): Promise<AuthResult> => {
    const email = (profileData.email || '').trim().toLowerCase();
    const fullName = (profileData.fullName || '').trim();
    const password = profileData.password || '';
    const requestedRole = profileData.role || 'buyer';
    const role: UserRole = isStaffRole(requestedRole) ? 'buyer' : requestedRole;

    try {
      const response = await ApiClient.signup({
        fullName,
        email,
        password,
        role,
        companyName: profileData.companyName,
        phone: profileData.phone,
        country: profileData.country,
      });
      const { token, ...saved } = response as UserProfile & { token?: string };
      if (token) setAuthToken(token);
      const updated = [...profiles.filter((p) => p.id !== saved.id), saved];
      setProfiles(updated);
      StorageRepository.saveProfiles(updated);
      setCurrentUser(saved);
      return { ok: true, user: saved };
    } catch (err: any) {
      if (typeof err?.status === 'number') {
        return { ok: false, error: err.message || 'Unable to create account.' };
      }

      // Network / offline fallback
      const cached = StorageRepository.getProfiles();
      if (cached.some((p) => p.email.toLowerCase() === email)) {
        return { ok: false, error: 'An account with this email already exists.' };
      }
      const newProfile: UserProfile = {
        id: `user-${Date.now()}`,
        email: email || 'user@example.com',
        fullName: fullName || 'Registered User',
        role,
        companyName: profileData.companyName || '',
        phone: profileData.phone || '',
        country: profileData.country || (role === 'buyer' ? 'International' : 'Bangladesh'),
        accountStatus: 'active',
        createdAt: new Date().toISOString(),
        avatarUrl: profileData.avatarUrl,
      };
      const updated = [...cached, newProfile];
      setProfiles(updated);
      StorageRepository.saveProfiles(updated);
      setCurrentUser(newProfile);
      return { ok: true, user: newProfile };
    }
  };

  const logout = () => {
    ApiClient.logout().catch(() => {});
    setAuthToken(undefined);
    setCurrentUser(null);
    if (isSupabaseConfigured) {
      supabase.auth.signOut().catch(() => {});
    }
  };

  const switchRole = (newRole: UserRole) => {
    // Demo persona switching is strictly restricted to non-staff roles
    if (isStaffRole(newRole)) {
      return;
    }

    const match = profiles.find((p) => p.role === newRole);
    if (match) {
      setAuthToken(undefined);
      setCurrentUser(match);
      return;
    }

    const dummy: UserProfile = {
      id: `user-${newRole}-${Date.now()}`,
      email: `${newRole}@linkrmg.com`,
      fullName: `${newRole.toUpperCase()} Account`,
      role: newRole,
      accountStatus: 'active',
      createdAt: new Date().toISOString(),
    };

    const updated = [...profiles, dummy];
    setProfiles(updated);
    StorageRepository.saveProfiles(updated);
    setAuthToken(undefined);
    setCurrentUser(dummy);

    ApiClient.upsertProfile(dummy).catch(() => {});
  };

  const updateUserProfile = async (
    profileId: string,
    updates: { role?: UserRole; accountStatus?: AccountStatus; permissions?: AdminPermission[] }
  ): Promise<UpdateProfileResult> => {
    const actor = { id: currentUser?.id || '', fullName: currentUser?.fullName || 'Administrator' };
    try {
      const { profile, auditLog } = await ApiClient.updateProfileAdmin(profileId, updates, actor);
      const updated = profiles.map((p) => (p.id === profileId ? profile : p));
      setProfiles(updated);
      StorageRepository.saveProfiles(updated);
      if (currentUser?.id === profileId) {
        setCurrentUser(profile);
      }
      return { ok: true, auditLog };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Unable to update user profile. Backend authorization required.' };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        profiles,
        role: currentUser?.role || 'buyer',
        isAuthenticated: !!currentUser,
        login,
        verifyMfaLogin,
        register,
        logout,
        refreshSession,
        switchRole,
        updateUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
