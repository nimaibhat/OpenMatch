import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

interface User {
  id: number;
  username: string;
  email?: string;
  bio?: string;
  location?: string;
  company?: string;
  public_repos: number;
  followers: number;
  following: number;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (username: string) => Promise<void>;
  logout: () => void;
  updateUser: (userData: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for existing session
    const sessionToken = localStorage.getItem('session_token');
    const userId = localStorage.getItem('user_id');
    
    if (sessionToken && userId) {
      // Validate session and get user data
      fetchUserProfile(parseInt(userId));
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUserProfile = async (userId: number) => {
    try {
      const response = await axios.get(`/api/user/${userId}/profile`);
      if (response.data.success) {
        setUser(response.data.profile);
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
      // Clear invalid session
      localStorage.removeItem('session_token');
      localStorage.removeItem('user_id');
    } finally {
      setLoading(false);
    }
  };

  const login = async (username: string) => {
    try {
      setLoading(true);
      
      const response = await axios.post('/api/auth/github', { username });
      
      if (response.data.success) {
        const { user: userData, session_token } = response.data;
        
        // Store session data
        localStorage.setItem('session_token', session_token);
        localStorage.setItem('user_id', userData.id.toString());
        
        // Set user state
        setUser(userData);
        
        toast.success(`Welcome back, ${userData.username}!`);
      }
    } catch (error: any) {
      console.error('Login error:', error);
      
      if (error.response?.data?.error) {
        toast.error(error.response.data.error);
      } else {
        toast.error('Failed to authenticate with GitHub');
      }
      
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    // Clear session data
    localStorage.removeItem('session_token');
    localStorage.removeItem('user_id');
    
    // Clear user state
    setUser(null);
    
    toast.success('Logged out successfully');
  };

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      setUser({ ...user, ...userData });
    }
  };

  const value: AuthContextType = {
    user,
    loading,
    login,
    logout,
    updateUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
