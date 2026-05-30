import { useRef, useState } from 'react';
import { useApiKey } from './hooks/useApiKey';
import { fetchPlaylist } from './services/youtube';
import { partitionSongs } from './services/partition';
import ApiKeySetup from './components/ApiKeySetup';
import PlaylistInput from './components/PlaylistInput';
import CassetteOutput from './components/CassetteOutput';
import './styles.css';

export default function App() {
  const { key, save: saveKey, clear: clearKey } = useApiKey();
  const [view, setView] = useState(key ? 'input' : 'setup');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [errorOrigin, setErrorOrigin] = useState('input');
  const abortRef = useRef(null);

  function goSetup() {
    cancelLoad();
    clearKey();
    setView('setup');
  }

  function goInput() {
    cancelLoad();
    setView('input');
  }

  function cancelLoad() {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }

  function handleKeySave(k) {
    saveKey(k);
    setView('input');
  }

  async function handlePlaylistSubmit(url) {
    cancelLoad();
    const controller = new AbortController();
    abortRef.current = controller;
    setView('loading');

    try {
      const { playlistTitle, songs, truncated } = await fetchPlaylist(url, key, controller.signal);

      if (songs.length === 0) {
        throw Object.assign(
          new Error('No playable songs found in this playlist.'),
          { origin: 'input' }
        );
      }

      const { sideA, sideB, sideADuration, sideBDuration, tapeLengthSeconds } = partitionSongs(songs);
      setResult({ playlistTitle, sideA, sideB, sideADuration, sideBDuration, tapeLengthSeconds, truncated });
      setView('result');
    } catch (e) {
      if (e.name === 'AbortError') return; // user cancelled — view already changed
      setError(e.message || 'Something went wrong.');
      setErrorOrigin(e.origin || 'input');
      setView('error');
    } finally {
      abortRef.current = null;
    }
  }

  if (view === 'setup') {
    return <ApiKeySetup onSave={handleKeySave} />;
  }

  if (view === 'input') {
    return <PlaylistInput onSubmit={handlePlaylistSubmit} onChangeKey={goSetup} />;
  }

  if (view === 'loading') {
    return (
      <div className="screen loading-screen">
        <div className="spinner" aria-label="Loading" />
        <p>Loading playlist…</p>
        <button className="btn btn-secondary" onClick={goInput}>
          Cancel
        </button>
      </div>
    );
  }

  if (view === 'error') {
    return (
      <div className="screen error-screen">
        <p className="error-message">{error}</p>
        <button className="btn btn-secondary" onClick={() => setView(errorOrigin)}>
          Back
        </button>
      </div>
    );
  }

  if (view === 'result' && result) {
    return (
      <CassetteOutput
        {...result}
        onNewMixtape={goInput}
      />
    );
  }

  return null;
}
