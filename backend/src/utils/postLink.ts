import env from '../config/env';

export const playPackage = 'com.vapronix.shubhstatus.photo.quotes.wishes.status.maker';

export function playPostLink(id: string) {
  const url = new URL('https://play.google.com/store/apps/details');
  url.searchParams.set('id', playPackage);
  url.searchParams.set('referrer', 'post=' + id);
  return url.href;
}

export function sharePostLink(id: string) {
  // The request host can be the sender's loopback address (e.g. adb reverse).
  // Only advertise an explicitly configured HTTPS origin to other devices.
  if (env.publicBaseUrl) {
    const url = new URL(env.publicBaseUrl);
    if (url.protocol === 'https:' && url.hostname !== 'localhost' &&
        !url.hostname.startsWith('127.') && url.hostname !== '[::1]') {
      return new URL('/g/' + id, url.origin).href;
    }
  }
  return playPostLink(id);
}
