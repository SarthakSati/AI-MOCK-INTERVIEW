import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'candidate' | 'admin' | 'recruiter' | 'placement-officer';
}

interface CandidateProfile {
  phone?: string;
  college?: string;
  branch?: string;
  course?: string;
  year?: number;
  skills: string[];
  targetRole?: string;
  resumeUrl?: string;
  profileCompletion: number;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  profile: CandidateProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<string | null>;
  register: (name: string, email: string, password: string, role: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  updateProfile: (data: Partial<CandidateProfile> & { name?: string }) => Promise<boolean>;
  loadUserAndProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadUserAndProfile = async () => {
    const storedToken = localStorage.getItem('token');
    if (storedToken) {
      setToken(storedToken);
      try {
        const profileRes = await api.get('/users/profile');
        if (profileRes.data.success) {
          const profileData = profileRes.data.data;
          setProfile(profileData);
          if (profileData.user) {
            setUser({
              id: profileData.user.id || profileData.user._id,
              name: profileData.user.name,
              email: profileData.user.email,
              role: profileData.user.role
            });
          }
        }
      } catch (err) {
        console.error('Failed to load profile details:', err);
        logout();
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadUserAndProfile();
  }, []);

  const login = async (email: string, password: string): Promise<string | null> => {
    try {
      const res = await api.post('/auth/login', { email, password });
      if (res.data.success) {
        const { token: userToken, user: userData } = res.data.data;
        localStorage.setItem('token', userToken);
        setToken(userToken);
        setUser({
          id: userData.id || userData._id,
          name: userData.name,
          email: userData.email,
          role: userData.role
        });
        // Fetch full profile details
        const profileRes = await api.get('/users/profile');
        if (profileRes.data.success) {
          const profileData = profileRes.data.data;
          setProfile(profileData);
          if (profileData.user) {
            setUser({
              id: profileData.user.id || profileData.user._id,
              name: profileData.user.name,
              email: profileData.user.email,
              role: profileData.user.role
            });
          }
        }
        return userData.role;
      }
      return null;
    } catch (err) {
      console.error('Login request failed:', err);
      return null;
    }
  };


  const register = async (name: string, email: string, password: string, role: string): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await api.post('/auth/register', { name, email, password, role });
      return { success: res.data.success, message: res.data.message };
    } catch (err: any) {
      console.error('Registration request failed:', err);
      const errMsg = err?.response?.data?.message || 'Database connection error or backend server is not running.';
      return { success: false, message: errMsg };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setProfile(null);
  };

  const updateProfile = async (data: Partial<CandidateProfile> & { name?: string }): Promise<boolean> => {
    try {
      const res = await api.put('/users/profile', data);
      if (res.data.success) {
        setProfile(res.data.data);
        if (data.name && user) {
          setUser({ ...user, name: data.name });
        }
        return true;
      }
      return false;
    } catch (err) {
      console.error('Profile update failed:', err);
      return false;
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, profile, loading, login, register, logout, updateProfile, loadUserAndProfile }}>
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
