import { supabase } from './supabase';

const OWNER_KEY = 'daynest-push-owner';
let pending: Promise<unknown> = Promise.resolve();
function serial<T>(work: () => Promise<T>): Promise<T> {
  const result = pending.then(work, work);
  pending = result.catch(() => undefined);
  return result;
}

export function registerPush(userId: string): Promise<boolean> {
  return serial(async () => {
    const key = import.meta.env.VITE_VAPID_PUBLIC_KEY;
    if (!key || !window.isSecureContext || !('serviceWorker' in navigator) || !('PushManager' in window) || Notification.permission !== 'granted') return false;
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise<undefined>(resolve => setTimeout(resolve, 5000))]);
    if (!reg?.active) return false;
    const { data: auth } = await supabase.auth.getUser();
    if (auth.user?.id !== userId) return false;
    const bytes = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(key.length / 4) * 4, '=')), c => c.charCodeAt(0));
    let sub = await reg.pushManager.getSubscription();
    const existingKey = sub?.options.applicationServerKey;
    const sameKey = existingKey && new Uint8Array(existingKey).length === bytes.length && new Uint8Array(existingKey).every((b, i) => b === bytes[i]);
    if (sub && (localStorage.getItem(OWNER_KEY) !== userId || !sameKey)) {
      if (!(await sub.unsubscribe())) throw new Error('Could not retire previous push subscription');
      sub = null;
    }
    const hadSubscription = !!sub;
    sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes });
    const { data: current } = await supabase.auth.getUser();
    if (current.user?.id !== userId) { await sub.unsubscribe(); return false; }
    const { error } = await supabase.from('push_devices').upsert({ user_id: userId, endpoint: sub.endpoint, subscription: sub.toJSON() });
    if (error) { if (!hadSubscription) await sub.unsubscribe(); throw error; }
    localStorage.setItem(OWNER_KEY, userId);
    return true;
  });
}

export function unregisterPush(userId: string): Promise<void> {
  return serial(async () => {
    if (!('serviceWorker' in navigator)) return;
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      const endpoint = sub.endpoint;
      const { error } = await supabase.from('push_devices').delete().eq('user_id', userId).eq('endpoint', endpoint);
      const removed = await sub.unsubscribe();
      if (error && !removed) throw error;
    }
    localStorage.removeItem(OWNER_KEY);
  });
}
