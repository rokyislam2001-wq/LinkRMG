import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile, UserRole } from '../types';
import { StorageRepository } from '../lib/storage';
import { ApiClient } from '../lib/api';

export interface AuthResult {
  ok: boolean;
  error?: string;
}

export interface RegisterPayload extends Partial<UserProfile> {
  password?: string;
}

interface AuthContextType {
  currentUser: UserProfile | null;
  role: UserRole;
  isAuthenticated: boolean;
  login: (email: string, password?: string, role?: UserRole) => Promise<AuthResult>;
  register: (profileData: RegisterPayload) => Promise<AuthResult>;
  logout: () => void;
  switchRole: (role: UserRole) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const CURRENT_USER_KEY = 'loomatrix_active_user_v1';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profiles, setProfiles] = useState<UserProfile[]>(() => StorageRepository.getProfiles());
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem(CURRENT_USER_KEY);
      if (saved) return JSON.parse(saved);
      const cachedProfiles = StorageRepository.getProfiles();
      return cachedProfiles.find((p) => p.role === 'buyer') || cachedProfiles[0] || null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    let active = true;
    ApiClient.getProfiles()
      .then((dbProfiles) => {
        if (!active || dbProfiles.length === 0) return;
        setProfiles(dbProfiles);
        StorageRepository.saveProfiles(dbProfiles);
        setCurrentUser((prev) => {
          if (!prev) return null;
          return dbProfiles.find((p) => p.id === prev.id || p.email === prev.email) || prev;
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

  const login = async (email: string, password?: string, targetRole?: UserRole): Promise<AuthResult> => {
    try {
      const user = await ApiClient.login({ email, password });
      const updated = [...profiles.filter((p) => p.id !== user.id), user];
      setProfiles(updated);
      StorageRepository.saveProfiles(updated);
      setCurrentUser(user);
      return { ok: true };
    } catch (err: any) {
      if (typeof err?.status === 'number') {
        return { ok: false, error: err.message || 'Invalid email or password.' };
      }

      // Network / offline fallback
      const cached = StorageRepository.getProfiles();
      let found = cached.find((p) => p.email.toLowerCase() === email.toLowerCase());
      if (!found && targetRole) {
        found = cached.find((p) => p.role === targetRole);
      }
      if (found) {
        setCurrentUser(found);
        return { ok: true };
      }
      return { ok: false, error: 'No account found for that email. Please sign up first.' };
    }
  };

  const register = async (profileData: RegisterPayload): Promise<AuthResult> => {
    const email = (profileData.email || '').trim().toLowerCase();
    const fullName = (profileData.fullName || '').trim();
    const password = profileData.password || '';
    const role = profileData.role || 'buyer';

    try {
      const saved = await ApiClient.signup({
        fullName,
        email,
        password,
        role,
        companyName: profileData.companyName,
        phone: profileData.phone,
      });
      const updated = [...profiles.filter((p) => p.id !== saved.id), saved];
      setProfiles(updated);
      StorageRepository.saveProfiles(updated);
      setCurrentUser(saved);
      return { ok: true };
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
        accountStatus: 'active',
        createdAt: new Date().toISOString(),
        avatarUrl: profileData.avatarUrl,
      };
      const updated = [...cached, newProfile];
      setProfiles(updated);
      StorageRepository.saveProfiles(updated);
      setCurrentUser(newProfile);
      return { ok: true };
    }
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const switchRole = (newRole: UserRole) => {
    const match = profiles.find((p) => p.role === newRole);
    if (match) {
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
    setCurrentUser(dummy);

    ApiClient.upsertProfile(dummy).catch(() => {});
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        role: currentUser?.role || 'buyer',
        isAuthenticated: !!currentUser,
        login,
        register,
        logout,
        switchRole,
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
