import { Platform } from 'react-native';

export const APP_NAME = 'Atlas';

/** The installable web app (home-screen build) starts empty; the demo build has sample trips. */
export const WEB_APP = Platform.OS === 'web' && process.env.EXPO_PUBLIC_DEMO === '0';
export const DEMO = Platform.OS === 'web' && process.env.EXPO_PUBLIC_DEMO !== '0';

export const HEADLINE = 'Every country you’ve been to, on one map.';
export const SUBHEAD = 'Log your trips, light up the world, and see how much of it you’ve covered.';
