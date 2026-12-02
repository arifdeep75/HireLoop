
import { createAuthClient } from 'better-auth/react';
import { emailOTPClient } from 'better-auth/client/plugins';
import { expoClient } from '@better-auth/expo/client';
import * as SecureStore from 'expo-secure-store';

import { API_URL } from '../config/api';

export const authClient = createAuthClient({
  baseURL: API_URL,
  plugins: [
    expoClient({
      scheme: 'hireloop',
      storage: SecureStore,
      storagePrefix: 'hireloop',
    }),
    emailOTPClient(),
  ],
});
