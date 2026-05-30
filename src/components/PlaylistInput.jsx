import { useState } from 'react';

export default function PlaylistInput({ onSubmit, onChangeKey }) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');

  function handleSubmit() {
    const trimmed = url.trim();
    if (!trimmed) { setError('Please enter a URL.'); return; }
    setError('');
    onSubmit(trimmed);
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') handleSubmit();
  }

  return (
    <div className="screen playlist-input">
      <h1 className="app-title">Cassette Mixtape</h1>
      <p className="screen-hint">Paste a YouTube playlist URL to generate your tape track listing.</p>

      <div className="input-row">
        <input
          type="url"
          className="url-input"
          placeholder="Paste YouTube playlist URL…"
          value={url}
          onChange={e => setUrl(e.target.value)}
          onKeyDown={handleKeyDown}
          autoFocus
        />
        <button className="btn btn-primary" onClick={handleSubmit}>
          Load
        </button>
      </div>

      {error && <p className="inline-error">{error}</p>}

      <button className="link-btn" onClick={onChangeKey}>
        Change API key
      </button>
    </div>
  );
}
