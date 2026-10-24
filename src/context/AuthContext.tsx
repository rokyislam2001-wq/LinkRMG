import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile, UserRole } from '../types';
import { StorageRepository } from '../lib/storage';

interface AuthContextType {
  currentUser: UserProfile | null;
  role: UserRole;
  isAuthenticated: boolean;
  login: (email: string, role?: UserRole) => Promise<boolean>;
  register: (profileData: Partial<UserProfile>) => Promise<boolean>;
  logout: () => void;
  switchRole: (role: UserRole) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const CURRENT_USER_KEY = 'loomatrix_active_user_v1';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem(CURRENT_USER_KEY);
      if (saved) return JSON.parse(saved);
      // Default to Buyer role for an exploratory experience
      const profiles = StorageRepository.getProfiles();
      return profiles.find(p => p.role === 'buyer') || profiles[0] || null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(currentUser));
    } else {
      localStorage.removeItem(CURRENT_USER_KEY);
    }
  }, [currentUser]);

  const login = async (email: string, targetRole?: UserRole): Promise<boolean> => {
    const profiles = StorageRepository.getProfiles();
    let found = profiles.find(p => p.email.toLowerCase() === email.toLowerCase());
    
    if (!found && targetRole) {
      found = profiles.find(p => p.role === targetRole);
    }

    if (found) {
      setCurrentUser(found);
      return true;
    }

    // If new user email, auto-create a profile
    const newProfile: UserProfile = {
      id: `user-${Date.now()}`,
      email,
      fullName: email.split('@')[0].replace('.', ' '),
      role: targetRole || 'buyer',
      companyName: 'New Entity',
      accountStatus: 'active',
      createdAt: new Date().toISOString()
    };
    StorageRepository.saveProfiles([...profiles, newProfile]);
    setCurrentUser(newProfile);
    return true;
  };

  const register = async (profileData: Partial<UserProfile>): Promise<boolean> => {
    const profiles = StorageRepository.getProfiles();
    const newProfile: UserProfile = {
      id: `user-${Date.now()}`,
      email: profileData.email || 'user@example.com',
      fullName: profileData.fullName || 'Registered User',
      role: profileData.role || 'buyer',
      companyName: profileData.companyName || '',
      phone: profileData.phone || '',
      accountStatus: 'active',
      createdAt: new Date().toISOString(),
      avatarUrl: profileData.avatarUrl
    };
    StorageRepository.saveProfiles([...profiles, newProfile]);
    setCurrentUser(newProfile);
    return true;
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const switchRole = (newRole: UserRole) => {
    const profiles = StorageRepository.getProfiles();
    const match = profiles.find(p => p.role === newRole);
    if (match) {
      setCurrentUser(match);
    } else {
      // create role profile if none exists
      const dummy: UserProfile = {
        id: `user-${newRole}-${Date.now()}`,
        email: `${newRole}@loomatrix.example.com`,
        fullName: `${newRole.toUpperCase()} Account`,
        role: newRole,
        accountStatus: 'active',
        createdAt: new Date().toISOString()
      };
      StorageRepository.saveProfiles([...profiles, dummy]);
      setCurrentUser(dummy);
    }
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
        switchRole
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
