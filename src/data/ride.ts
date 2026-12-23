// Eindhoven to Bohemia, 14–23 May 2025.
// Stops come from the public Polarsteps trip, rounded to about a kilometre.
// Notes are quoted from the same diary.

type LonLat = [lon: number, lat: number];

interface Day {
  to: string;
  note: string;
  stops: LonLat[];
}

export const START: LonLat = [5.47, 51.44]; // Eindhoven

export const DAYS: Day[] = [
  {
    to: 'Cologne',
    note: 'Quick lunch, then back on the 🚲',
    stops: [[5.89,51.34], [6.82,51.11], [7,50.93]],
  },
  {
    to: 'Koblenz',
    note: 'Started late, had some problems, made some friends along the way',
    stops: [[7.03,50.81], [7.11,50.74], [7.23,50.58], [7.31,50.51], [7.52,50.42], [7.59,50.36], [7.62,50.38]],
  },
  {
    to: 'Frankfurt',
    note: '6 Corny Bars, 4 Baklavas, 2 huge Döners + breakfast. Still could eat',
    stops: [[7.59,50.31], [7.64,50.27], [7.73,50.14], [7.85,50.01], [8.36,50], [8.66,50.1]],
  },
  {
    to: 'Aschaffenburg',
    note: 'Detoured to Hanau, needed a rest… And mainly to fix the website in a public library',
    stops: [[8.92,50.13], [8.98,50.04], [9.07,49.98], [9.14,49.98]],
  },
  {
    to: 'Würzburg',
    note: 'They wouldn’t take me on the Autobahn, because I was too fast',
    stops: [[9.17,49.97], [9.15,49.9], [9.16,49.81], [9.22,49.73], [9.25,49.7], [9.38,49.78], [9.52,49.76], [9.93,49.79]],
  },
  {
    to: 'Bamberg',
    note: 'Goodbye, gorgeous city. Afternoon race to Bamberg (106km) begins',
    stops: [[9.93,49.79], [10.15,49.87], [10.18,49.92], [10.23,50.04], [10.67,49.97], [10.88,49.89]],
  },
  {
    to: 'Hilpoltstein',
    note: 'Day 7 of this madness complete. Saw like 5 cats today!',
    stops: [[11.05,49.72], [11.05,49.46], [11.25,49.17]],
  },
  {
    to: 'Regensburg',
    note: 'Soaking wet - got caught in unexpected rain, but Day 8 complete',
    stops: [[11.35,49.05], [11.47,49.04], [12.1,49.02]],
  },
  {
    to: 'Pilsen',
    note: 'Started at 11:00 after 4 hours of sleep, had to seek cover multiple times due to soaking rain',
    stops: [[12.49,49.18], [12.67,49.22], [12.84,49.31], [12.84,49.34], [13.38,49.77]],
  },
  {
    to: 'Central Bohemia',
    note: 'I have arrived! […] going to finish the Best Man speech now before tomorrow',
    stops: [[13.79,50.07]],
  },
];

// Equirectangular projection, squeezed at the route's mean latitude.
const MID_LAT = 50.2;
const WEST = 5.47;
const NORTH = 51.44;
const X_PER_DEG = 115;
const Y_PER_DEG = X_PER_DEG / Math.cos((MID_LAT * Math.PI) / 180);
const MARGIN = { left: 14, top: 40 };

export const MAP = { width: 1000, height: 520 };

export const project = ([lon, lat]: LonLat): [number, number] => [
  Math.round((MARGIN.left + (lon - WEST) * X_PER_DEG) * 10) / 10,
  Math.round((MARGIN.top + (NORTH - lat) * Y_PER_DEG) * 10) / 10,
];

const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// All stops in order. Ones too close to the last kept stop are dropped, except day ends.
const stops = DAYS.reduce(
  (kept, day, i) => {
    day.stops.forEach((stop, j) => {
      const at = project(stop);
      const endsDay = j === day.stops.length - 1;
      if (!endsDay && dist(at, kept.at(-1)!.at) < 9) return;
      if (endsDay && kept.at(-1)!.day === i && dist(at, kept.at(-1)!.at) < 9) kept.pop();
      kept.push({ at, day: i });
    });
    return kept;
  },
  [{ at: project(START), day: -1 }],
);

// Curve through every stop: tangents follow the neighbours, handles stay within a third
// of the segment so the line never swings past a town.
const tangent = (i: number): [number, number] => {
  const a = stops[Math.max(0, i - 1)].at;
  const b = stops[Math.min(stops.length - 1, i + 1)].at;
  const length = dist(a, b) || 1;
  return [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
};

const round = (n: number) => Math.round(n * 10) / 10;

const curve = (i: number) => {
  const [from, to] = [stops[i - 1].at, stops[i].at];
  const [t0, t1] = [tangent(i - 1), tangent(i)];
  const reach = dist(from, to) / 3;
  return (
    'C' +
    [
      from[0] + t0[0] * reach,
      from[1] + t0[1] * reach,
      to[0] - t1[0] * reach,
      to[1] - t1[1] * reach,
      ...to,
    ]
      .map(round)
      .join(' ')
  );
};

/** One SVG path per day; each starts where the previous day ended. */
export const LEGS = DAYS.map((_, day) => {
  const indexes = stops.map((s, i) => (s.day === day ? i : -1)).filter((i) => i > 0);
  const from = stops[indexes[0] - 1].at;
  return {
    d: `M${from.join(' ')}${indexes.map(curve).join('')}`,
    end: stops[indexes.at(-1)!].at,
  };
});
