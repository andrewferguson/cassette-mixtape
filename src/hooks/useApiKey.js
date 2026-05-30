import { useState } from 'react';

export function useApiKey() {
  const [key, setKey] = useState(() => {
    try { return localStorage.getItem('yt_api_key') || ''; }
    catch { return ''; }
  });

  const save = (k) => {
    try { localStorage.setItem('yt_api_key', k); } catch {}
    setKey(k);
  };

  const clear = () => {
    try { localStorage.removeItem('yt_api_key'); } catch {}
    setKey('');
  };

  return { key, save, clear };
}
