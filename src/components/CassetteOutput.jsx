import SideList from './SideList';
import { tapeLabel } from '../services/partition';
import { formatDuration } from '../utils';

export default function CassetteOutput({ playlistTitle, sideA, sideB, sideADuration, sideBDuration, tapeLengthSeconds, truncated, onNewMixtape }) {
  const label = tapeLabel(tapeLengthSeconds);
  const sideLength = tapeLengthSeconds / 2;
  const blankA = Math.max(0, sideLength - sideADuration);
  const blankB = Math.max(0, sideLength - sideBDuration);

  return (
    <div className="cassette-output">
      {playlistTitle && <h1 className="playlist-title">{playlistTitle}</h1>}

      <p className="tape-summary">
        {label} &middot; {formatDuration(blankA)} blank per side
      </p>

      {truncated && (
        <p className="truncation-warning">
          Only the first 1,000 songs were loaded — playlist was truncated.
        </p>
      )}

      <div className="sides-container">
        <SideList
          label="Side A"
          songs={sideA}
          sideDuration={sideADuration}
          blankSeconds={blankA}
        />
        <SideList
          label="Side B"
          songs={sideB}
          sideDuration={sideBDuration}
          blankSeconds={blankB}
        />
      </div>

      <button className="btn btn-secondary" onClick={onNewMixtape}>
        New mixtape
      </button>
    </div>
  );
}
