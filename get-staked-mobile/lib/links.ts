import { openBrowserAsync } from 'expo-web-browser';

/** Where "Email us" goes. The button stays hidden until there is an address. */
export const SUPPORT_EMAIL = '';

const SITE = 'https://getstaked.ca';

/**
 * Opens a page of the website over the app. A plain link would come straight back here,
 * because the app opens getstaked.ca links itself.
 */
export const openSite = (page: 'privacy' | 'terms') => {
  openBrowserAsync(`${SITE}/${page}`).catch((err) => console.warn('Could not open the page:', err));
};
