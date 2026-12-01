
import { Platform } from 'react-native';

// Physical devices cannot reach the host machine via "localhost".
// Set EXPO_PUBLIC_API_URL to your computer's LAN IP, e.g. http://192.168.9.103:5001
const configuredUrl = process.env.EXPO_PUBLIC_API_URL;

const fallbackUrl = Platform.select({
  android: 'http://10.0.2.2:5001',
  default: 'http://localhost:5001',
});

export const API_URL = (configuredUrl || fallbackUrl).replace(/\/+$/, '');
