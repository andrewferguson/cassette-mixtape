import { useState } from 'react';

export default function ApiKeySetup({ onSave }) {
  const [key, setKey] = useState('');
  const [show, setShow] = useState(false);

  function handleSave() {
    const trimmed = key.trim();
    if (!trimmed) return;
    onSave(trimmed);
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') handleSave();
  }

  return (
    <div className="screen api-key-setup">
      <h1 className="app-title">Cassette Mixtape</h1>
      <p className="screen-hint">Enter your YouTube Data API v3 key to get started.</p>

      <div className="key-field">
        <div className="input-row">
          <input
            type={show ? 'text' : 'password'}
            className="key-input"
            placeholder="API key"
            value={key}
            onChange={e => setKey(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
          />
          <button
            type="button"
            className="toggle-btn"
            onClick={() => setShow(s => !s)}
            aria-label={show ? 'Hide API key' : 'Show API key'}
          >
            {show ? 'Hide' : 'Show'}
          </button>
        </div>
        <button className="btn btn-primary" onClick={handleSave} disabled={!key.trim()}>
          Save
        </button>
      </div>

      <div className="api-instructions">
        <p>To get a key:</p>
        <ol>
          <li>Go to <strong>console.cloud.google.com</strong></li>
          <li>Enable <strong>YouTube Data API v3</strong></li>
          <li>Create an <strong>API key</strong> under Credentials</li>
          <li>Restrict it to HTTP referrers: <code>https://&lt;you&gt;.github.io/*</code></li>
        </ol>
      </div>
    </div>
  );
}
