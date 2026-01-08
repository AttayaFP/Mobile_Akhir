import React, { createContext, useState, useEffect, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { API_ENDPOINTS } from '../config/api';

interface User {
  id: number;
  nama_lengkap: string;
  email: string;
  no_telepon?: string;
  alamat?: string;
  kode_member?: string;
  kategori_pelanggan?: string;
  foto?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (userData: User, accessToken: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (userData: User) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStorageData();
  }, []);

  const loadStorageData = async () => {
    try {
      const storedUser = await AsyncStorage.getItem('@auth_user');
      const storedToken = await AsyncStorage.getItem('@auth_token');

      if (storedUser && storedToken) {
        setUser(JSON.parse(storedUser));
        setToken(storedToken);
      }
    } catch (e) {
      console.error('Failed to load storage data', e);
    } finally {
      setLoading(false);
    }
  };

  const login = async (userData: User, accessToken: string) => {
    try {
      await AsyncStorage.setItem('@auth_user', JSON.stringify(userData));
      await AsyncStorage.setItem('@auth_token', accessToken);
      setUser(userData);
      setToken(accessToken);
    } catch (e) {
      console.error('Failed to save login data', e);
    }
  };

  const logout = async () => {
    try {
      // Call backend to revoke token
      if (token) {
        await fetch(API_ENDPOINTS.LOGOUT, {
          method: 'POST',
          headers: {
            'Accept': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
        });
      }
    } catch (e) {
      console.log('Backend logout failed or token already invalid', e);
    } finally {
      // Always logout locally
      try {
        await AsyncStorage.removeItem('@auth_user');
        await AsyncStorage.removeItem('@auth_token');
        setUser(null);
        setToken(null);
      } catch (e) {
        console.error('Failed to remove login data', e);
      }
    }
  };

  const updateUser = async (userData: User) => {
    try {
      await AsyncStorage.setItem('@auth_user', JSON.stringify(userData));
      setUser(userData);
    } catch (e) {
      console.error('Failed to update user data', e);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
