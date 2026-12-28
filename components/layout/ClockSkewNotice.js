'use client';

import { useEffect, useState } from 'react';

const CLOCK_SAMPLES = 3;
const MAX_ROUND_TRIP_MS = 1500;
const MIN_CLOCK_SKEW_MS = 60_000;

async function sampleClock() {
  const start = Date.now();
  const response = await fetch('/api/clock', { cache: 'no-store' });
  const end = Date.now();
  if (!response.ok) throw new Error(`Clock check failed with status ${response.status}.`);

  const { serverTime } = await response.json();
  if (!Number.isFinite(serverTime)) throw new Error('Clock check returned an invalid timestamp.');

  return {
    offset: serverTime - (start + end) / 2,
    roundTrip: end - start,
  };
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

export default function ClockSkewNotice() {
  const [offset, setOffset] = useState(null);

  useEffect(() => {
    let active = true;

    Promise.all(Array.from({ length: CLOCK_SAMPLES }, () => sampleClock()))
      .then((samples) => {
        const reliable = samples.filter((sample) => sample.roundTrip <= MAX_ROUND_TRIP_MS);
        if (reliable.length < 2) return;

        const measuredOffset = median(reliable.map((sample) => sample.offset));
        const uncertainty = median(reliable.map((sample) => sample.roundTrip / 2));
        if (Math.abs(measuredOffset) > Math.max(MIN_CLOCK_SKEW_MS, uncertainty * 4) && active) {
          setOffset(measuredOffset);
        }
      })
      .catch((error) => {
        console.error('Could not verify clock synchronization.', error);
      });

    return () => {
      active = false;
    };
  }, []);

  if (offset === null) return null;

  const minutes = Math.max(1, Math.round(Math.abs(offset) / 60_000));
  const direction = offset > 0 ? 'behind' : 'ahead';

  return (
    <p className="form-error" role="alert">
      Your device clock appears about {minutes} minute{minutes === 1 ? '' : 's'} {direction} this service. Set your date and time to automatic, then reload; an incorrect clock can prevent sign-in.
    </p>
  );
}
