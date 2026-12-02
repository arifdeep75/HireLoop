import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Physical devices cannot reach the host machine via "localhost".
// During development, derive the API host from the same LAN address the
// Expo dev server is using, so a changing Wi-Fi IP does not break the app.
const configuredUrl = process.env.EXPO_PUBLIC_API_URL;

const devHost = Constants.expoConfig?.hostUri?.match(
  /^(\d{1,3}(?:\.\d{1,3}){3})(?::\d+)?$/
)?.[1];

const runtimeUrl =
  __DEV__ && devHost ? `http://${devHost}:5001` : null;

const fallbackUrl = Platform.select({
  android: 'http://10.0.2.2:5001',
  default: 'http://localhost:5001',
});

export const API_URL = (
  runtimeUrl ||
  configuredUrl ||
  fallbackUrl
).replace(/\/+$/, '');
