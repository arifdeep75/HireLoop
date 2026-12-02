
import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
} from 'react';

import { authClient } from '../lib/auth-client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { data, isPending, error, refetch } = authClient.useSession();

  const signIn = useCallback((email, password) => {
    return authClient.signIn.email({ email, password });
  }, []);

  const signUp = useCallback(({ name, email, password, role }) => {
    return authClient.signUp.email({ name, email, password, role });
  }, []);

  const signOut = useCallback(async () => {
    const result = await authClient.signOut();
    await refetch();
    return result;
  }, [refetch]);

  const sendVerificationOtp = useCallback((email, type = 'email-verification') => {
    return authClient.emailOtp.sendVerificationOtp({ email, type });
  }, []);

  const verifyEmailOtp = useCallback((email, otp) => {
    return authClient.emailOtp.verifyEmail({ email, otp });
  }, []);

  const requestPasswordReset = useCallback((email) => {
    return authClient.emailOtp.requestPasswordReset({ email });
  }, []);

  const resetPassword = useCallback(({ email, otp, password }) => {
    return authClient.emailOtp.resetPassword({ email, otp, password });
  }, []);

  const value = useMemo(
    () => ({
      user: data?.user ?? null,
      session: data?.session ?? null,
      isPending,
      error,
      signIn,
      signUp,
      signOut,
      refetch,
      sendVerificationOtp,
      verifyEmailOtp,
      requestPasswordReset,
      resetPassword,
    }),
    [
      data,
      isPending,
      error,
      signIn,
      signUp,
      signOut,
      refetch,
      sendVerificationOtp,
      verifyEmailOtp,
      requestPasswordReset,
      resetPassword,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }

  return context;
}
