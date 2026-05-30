import { formatDuration } from '../utils';

export default function SideList({ label, songs, sideDuration, blankSeconds }) {
  return (
    <div className="side-list">
      <h2 className="side-label">{label}</h2>

      {songs.length === 0 ? (
        <p className="side-empty">— empty —</p>
      ) : (
        <ol className="track-list">
          {songs.map((song, i) => (
            <li key={song.id ?? i} className="track-item">
              <span className="track-title">{song.title}</span>
              <span className="track-duration">{formatDuration(song.durationSeconds)}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="side-footer">
        <span>Total: {formatDuration(sideDuration)}</span>
        {blankSeconds > 0 && (
          <span className="blank-time">{formatDuration(blankSeconds)} blank</span>
        )}
      </div>
    </div>
  );
}
