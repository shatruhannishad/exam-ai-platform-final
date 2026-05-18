import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import {
  User as FirebaseUser,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  updateProfile,
  sendPasswordResetEmail,
  sendEmailVerification as firebaseSendEmailVerification,
} from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import { setAuthTokenGetter } from '@workspace/api-client-react';

export interface AppUser extends FirebaseUser {
  role: 'student' | 'admin';
  isPremium: boolean;
  premiumPlan: string | null;
  premiumExpiry: string | null;
  trialUsed: boolean;
  xp: number;
  streak: number;
  rank: number;
}

interface AuthContextType {
  user: AppUser | null;
  loading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  register: (email: string, pass: string, displayName?: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  sendVerificationEmail: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function syncUserWithBackend(firebaseUser: FirebaseUser): Promise<AppUser> {
  try {
    const token = await firebaseUser.getIdToken();
    const res = await fetch('/api/users/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: firebaseUser.displayName,
        photoURL: firebaseUser.photoURL,
      }),
    });

    if (res.ok) {
      const profile = await res.json();
      return Object.assign(firebaseUser, {
        role: profile.role === 'admin' ? 'admin' as const : 'student' as const,
        isPremium: profile.isPremium,
        premiumPlan: profile.premiumPlan ?? null,
        premiumExpiry: profile.premiumExpiry ?? null,
        trialUsed: profile.trialUsed ?? false,
        xp: profile.xp,
        streak: profile.streak,
        rank: profile.rank,
      });
    }
  } catch {
    // If backend is unreachable, fall back to defaults
  }

  return Object.assign(firebaseUser, {
    role: 'student' as const,
    isPremium: false,
    premiumPlan: null,
    premiumExpiry: null,
    trialUsed: false,
    xp: 0,
    streak: 0,
    rank: 0,
  });
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  const syncAndSet = async (firebaseUser: FirebaseUser) => {
    setAuthTokenGetter(() => firebaseUser.getIdToken());
    const appUser = await syncUserWithBackend(firebaseUser);
    setUser(appUser);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        await syncAndSet(firebaseUser);
      } else {
        setAuthTokenGetter(null);
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, pass: string) => {
    const { user: fbUser } = await signInWithEmailAndPassword(auth, email, pass);
    await syncAndSet(fbUser);
  };

  const register = async (email: string, pass: string, displayName?: string) => {
    const { user: fbUser } = await createUserWithEmailAndPassword(auth, email, pass);
    if (displayName?.trim()) {
      await updateProfile(fbUser, { displayName: displayName.trim() });
    }
    // Send email verification immediately after registration
    try {
      await firebaseSendEmailVerification(fbUser);
    } catch {
      // Non-critical — user can resend later
    }
    await syncAndSet(fbUser);
  };

  const loginWithGoogle = async () => {
    const { user: fbUser } = await signInWithPopup(auth, googleProvider);
    await syncAndSet(fbUser);
  };

  const logout = async () => {
    setAuthTokenGetter(null);
    await firebaseSignOut(auth);
    setUser(null);
  };

  const refreshUser = async () => {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      await syncAndSet(auth.currentUser);
    }
  };

  const sendPasswordReset = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const sendVerificationEmail = async () => {
    if (auth.currentUser) {
      await firebaseSendEmailVerification(auth.currentUser);
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      login,
      register,
      loginWithGoogle,
      logout,
      refreshUser,
      sendPasswordReset,
      sendVerificationEmail,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
