import {AbsoluteFill, Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Fast zoom with a small overshoot, the signature Thai drama camera move. */
export const useSnap = (at: number, stiffness = 260) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: frame - at, fps, config: {damping: 13, stiffness, mass: 0.6}});
};

/** Decaying camera shake that restarts at every cue. */
export const useShake = (cues: number[], strength = 26, length = 13) => {
  const frame = useCurrentFrame();
  let x = 0;
  let y = 0;
  let rotate = 0;
  for (const cue of cues) {
    const age = frame - cue;
    if (age < 0 || age >= length) continue;
    const power = strength * (1 - age / length) ** 2;
    x += Math.sin(age * 2.6 + cue) * power;
    y += Math.cos(age * 3.3 + cue) * power * 0.8;
    rotate += Math.sin(age * 2.9) * power * 0.045;
  }
  return {x, y, rotate};
};

export const Camera: React.FC<{
  zoom?: number;
  x?: number;
  y?: number;
  rotate?: number;
  origin?: string;
  children: React.ReactNode;
}> = ({zoom = 1, x = 0, y = 0, rotate = 0, origin = '50% 50%', children}) => (
  <AbsoluteFill
    style={{transform: `translate(${x}px, ${y}px) rotate(${rotate}deg) scale(${zoom})`, transformOrigin: origin}}
  >
    {children}
  </AbsoluteFill>
);

export const Vignette: React.FC<{strength?: number}> = ({strength = 0.8}) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(ellipse 78% 62% at 50% 46%, transparent 35%, rgba(4,2,14,${strength * 0.55}) 75%, rgba(4,2,14,${strength}) 100%)`,
    }}
  />
);

export const Spotlight: React.FC<{x?: number; y?: number; strength?: number}> = ({x = 50, y = 45, strength = 0.7}) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(circle at ${x}% ${y}%, rgba(255,240,190,0.16) 0%, transparent 34%, rgba(5,3,18,${strength}) 72%)`,
    }}
  />
);

export const Letterbox: React.FC<{size: number}> = ({size}) => (
  <AbsoluteFill style={{justifyContent: 'space-between'}}>
    <div style={{height: size, background: '#000'}} />
    <div style={{height: size, background: '#000'}} />
  </AbsoluteFill>
);

export const Flash: React.FC<{at: number; length?: number; color?: string; peak?: number}> = ({at, length = 9, color = '#fff', peak = 1}) => {
  const frame = useCurrentFrame();
  if (frame < at || frame > at + length) return null;
  return (
    <AbsoluteFill
      style={{background: color, opacity: interpolate(frame, [at, at + 1, at + length], [peak * 0.95, peak, 0], clamp)}}
    />
  );
};

/** Manga focus lines. They redraw every second frame, as if hand drawn. */
export const SpeedLines: React.FC<{color?: string; count?: number; inner?: number; cx?: number; cy?: number}> = ({
  color = '#fff',
  count = 70,
  inner = 470,
  cx = 540,
  cy = 820,
}) => {
  const step = Math.floor(useCurrentFrame() / 2);
  const wedges = new Array(count).fill(0).map((_, i) => {
    const seed = `${step}-${i}`;
    const angle = ((i + random(seed)) / count) * Math.PI * 2;
    const half = 0.006 + random(`w${seed}`) * 0.016;
    const start = inner * (0.9 + random(`r${seed}`) * 0.55);
    const point = (a: number, r: number) => `${cx + Math.cos(a) * r},${cy + Math.sin(a) * r * 1.25}`;
    return `M${point(angle, start)}L${point(angle - half, 1700)}L${point(angle + half, 1700)}Z`;
  });
  return (
    <AbsoluteFill>
      <svg viewBox="0 0 1080 1920">
        <path d={wedges.join('')} fill={color} />
      </svg>
    </AbsoluteFill>
  );
};

export const Sunburst: React.FC<{a: string; b: string; cy?: number; speed?: number}> = ({a, b, cy = 820, speed = 0.5}) => {
  const frame = useCurrentFrame();
  const rays = new Array(16).fill(0).map((_, i) => {
    const from = (i / 16) * Math.PI * 2;
    const to = from + Math.PI / 16;
    return `M0,0L${Math.cos(from) * 1900},${Math.sin(from) * 1900}L${Math.cos(to) * 1900},${Math.sin(to) * 1900}Z`;
  });
  return (
    <AbsoluteFill style={{background: a}}>
      <svg viewBox="0 0 1080 1920">
        <defs>
          <radialGradient id="burst-glow">
            <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path d={rays.join('')} fill={b} transform={`translate(540 ${cy}) rotate(${frame * speed})`} />
        <circle cx="540" cy={cy} r="760" fill="url(#burst-glow)" />
      </svg>
    </AbsoluteFill>
  );
};

export const Lightning: React.FC<{at: number; x: number; flip?: boolean; color?: string}> = ({
  at,
  x,
  flip = false,
  color = '#FFF36B',
}) => {
  const age = useCurrentFrame() - at;
  if (age < 0 || age > 16 || age === 4 || age === 5) return null;
  let d = '';
  let px = 0;
  for (let i = 0; i <= 8; i++) {
    px = i === 0 ? 0 : (i % 2 ? 1 : -0.55) * (40 + random(`bolt${at}${x}${i}`) * 70);
    d += `${i ? 'L' : 'M'}${px},${i * 105}`;
  }
  return (
    <AbsoluteFill style={{opacity: interpolate(age, [8, 16], [1, 0], clamp)}}>
      <svg viewBox="0 0 1080 1920">
        <g transform={`translate(${x} -30) scale(${flip ? -1 : 1} 1)`} fill="none" strokeLinejoin="miter">
          <path d={d} stroke="#5a2bd0" strokeWidth="46" opacity="0.55" />
          <path d={d} stroke={color} strokeWidth="26" />
          <path d={d} stroke="#fff" strokeWidth="10" />
        </g>
      </svg>
    </AbsoluteFill>
  );
};

export const Snow: React.FC<{count?: number; opacity?: number}> = ({count = 90, opacity = 0.9}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{opacity}}>
      <svg viewBox="0 0 1080 1920">
        {new Array(count).fill(0).map((_, i) => {
          const depth = 0.35 + random(`d${i}`) * 0.65;
          const y = ((random(`y${i}`) * 2000 + frame * (3 + depth * 5)) % 2000) - 40;
          const x = random(`x${i}`) * 1080 + Math.sin(frame / (28 + i % 17) + i) * 34 * depth;
          return <circle key={i} cx={x} cy={y} r={3 + depth * 8} fill="#fff" opacity={0.35 + depth * 0.55} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

const PARTY = ['#ff3b5c', '#ffd600', '#22c37a', '#3aa0ff', '#ff8a1f', '#ffffff'];

/** Two cannons at the bottom corners, then gravity and air drag. */
export const Confetti: React.FC<{at: number; count?: number}> = ({at, count = 110}) => {
  const age = useCurrentFrame() - at;
  if (age < 0) return null;
  return (
    <AbsoluteFill>
      <svg viewBox="0 0 1080 1920">
        {new Array(count).fill(0).map((_, i) => {
          const left = i % 2 === 0;
          const r = (key: string) => random(`${key}${at}${i}`);
          const travel = (1 - Math.exp(-age / 17)) * (0.45 + r('p') * 0.6);
          const x = (left ? -20 : 1100) + (left ? 1 : -1) * travel * (180 + r('a') * 860);
          const y = 1560 - travel * (900 + r('b') * 900) + age * (3.4 + r('g') * 3.6) + Math.sin(age / 9 + i) * 14;
          const flip = Math.cos(age / (4 + r('f') * 5) + i);
          return (
            <rect
              key={i}
              x={-11}
              y={-16}
              width={22}
              height={32}
              rx={i % 3 === 0 ? 11 : 2}
              fill={PARTY[i % PARTY.length]}
              transform={`translate(${x} ${y}) rotate(${age * (4 + r('s') * 7) + i * 40}) scale(1 ${flip})`}
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

export const easeInOut = (frame: number, from: number, to: number, a: number, b: number) =>
  interpolate(frame, [from, to], [a, b], {...clamp, easing: Easing.inOut(Easing.cubic)});
