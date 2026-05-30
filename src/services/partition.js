const STANDARD_TAPES = [
  { label: 'C-46', minutes: 46 },
  { label: 'C-60', minutes: 60 },
  { label: 'C-90', minutes: 90 },
  { label: 'C-120', minutes: 120 },
];

function sideDuration(songs) {
  if (songs.length === 0) return 0;
  return songs.reduce((sum, s) => sum + s.durationSeconds, 0) + (songs.length - 1);
}

export function tapeLabel(tapeLengthSeconds) {
  const totalMinutes = tapeLengthSeconds / 60;
  const match = STANDARD_TAPES.find(t => t.minutes >= totalMinutes);
  return match ? match.label : `Custom (${Math.ceil(totalMinutes)} min)`;
}

export function partitionSongs(songs) {
  if (songs.length === 0) {
    return { sideA: [], sideB: [], tapeLengthSeconds: 0, truncated: false };
  }

  const n = songs.length;
  const adj = songs.map(s => s.durationSeconds + 1);
  const total = adj.reduce((a, b) => a + b, 0);
  const T = Math.floor(total / 2);

  // 2D boolean DP stored as flat Uint8Array: dp[i*(T+1) + s]
  const dp = new Uint8Array((n + 1) * (T + 1));
  dp[0 * (T + 1) + 0] = 1;

  for (let i = 1; i <= n; i++) {
    const a = adj[i - 1];
    const rowOffset = i * (T + 1);
    const prevRowOffset = (i - 1) * (T + 1);
    for (let s = 0; s <= T; s++) {
      dp[rowOffset + s] = dp[prevRowOffset + s] || (s >= a && dp[prevRowOffset + s - a]);
    }
  }

  // Find the largest reachable s* <= T
  let sStar = 0;
  for (let s = T; s >= 0; s--) {
    if (dp[n * (T + 1) + s]) {
      sStar = s;
      break;
    }
  }

  // Backtrack to reconstruct Side A
  const inSideA = new Array(n).fill(false);
  let remaining = sStar;
  for (let i = n; i >= 1; i--) {
    const a = adj[i - 1];
    if (dp[i * (T + 1) + remaining] && !dp[(i - 1) * (T + 1) + remaining]) {
      inSideA[i - 1] = true;
      remaining -= a;
    }
  }

  let sideA = songs.filter((_, i) => inSideA[i]).sort((a, b) => a.position - b.position);
  let sideB = songs.filter((_, i) => !inSideA[i]).sort((a, b) => a.position - b.position);

  // Always put songs on Side A first — swap if DP left Side A empty
  if (sideA.length === 0 && sideB.length > 0) {
    [sideA, sideB] = [sideB, sideA];
  }

  const sideADuration = sideDuration(sideA);
  const sideBDuration = sideDuration(sideB);
  const tapeLengthSeconds = 2 * Math.max(sideADuration, sideBDuration);

  return { sideA, sideB, sideADuration, sideBDuration, tapeLengthSeconds };
}
