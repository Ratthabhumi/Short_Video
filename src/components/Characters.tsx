import {createContext, useContext} from 'react';
import {interpolate, random, useCurrentFrame} from 'remotion';
import {FPS, Line} from '../timeline';

/**
 * The cast, drawn and rigged in code. Each character is an SVG <g> whose origin
 * is the centre of the head. A head is about 300 units wide, a body 720 tall.
 */

const INK = '#2b1a1c';
const LINE = 8;
const ink = {stroke: INK, strokeWidth: LINE, strokeLinecap: 'round', strokeLinejoin: 'round'} as const;
const thin = {fill: 'none', stroke: INK, strokeWidth: 5, strokeLinecap: 'round', strokeLinejoin: 'round'} as const;

export type Mood = 'neutral' | 'worried' | 'shock' | 'happy' | 'sly' | 'stern';
type Point = {x: number; y: number};

export type ActorProps = {
  mood?: Mood;
  /** Voice line to lip-sync, and the frame where it starts. */
  voice?: {line: Line; from: number};
  /** Hand positions relative to the head. */
  left?: Point;
  right?: Point;
  look?: Point;
  sweat?: number;
  tilt?: number;
  /** Something held in a hand, drawn over it. */
  holdLeft?: React.ReactNode;
  holdRight?: React.ReactNode;
};

type FaceState = {mood: Mood; open: number; wide: number; blink: number; look: Point; speaking: boolean};
const FaceContext = createContext<FaceState>({
  mood: 'neutral', open: 0, wide: 0.5, blink: 0, look: {x: 0, y: 0}, speaking: false,
});

const mouthAt = (voice: ActorProps['voice'], frame: number) => {
  if (!voice) return {open: 0, wide: 0.5};
  const [open, wide] = voice.line.mouth[frame - voice.from] ?? [0, 0.5];
  return {open, wide};
};

const blinkAt = (frame: number, seed: string) => {
  const slot = Math.floor(frame / 75);
  const at = 12 + random(`${seed}${slot}`) * 50;
  const age = (frame % 75) - at;
  return age < 0 || age > 6 ? 0 : 1 - Math.abs(age - 3) / 3;
};

const Limb: React.FC<{from: Point; to: Point; bend: number; color: string; cuff?: string; skin: string; width?: number}> = ({
  from, to, bend, color, cuff, skin, width = 74,
}) => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  const slack = Math.max(24, 330 - length) * 0.75 * (dy < 0 ? -bend : bend);
  const mid = {x: (from.x + to.x) / 2 - (dy / length) * slack, y: (from.y + to.y) / 2 + (dx / length) * slack};
  const end = Math.hypot(to.x - mid.x, to.y - mid.y) || 1;
  const ux = (to.x - mid.x) / end;
  const uy = (to.y - mid.y) / end;
  const d = `M${from.x},${from.y}Q${mid.x},${mid.y} ${to.x},${to.y}`;
  const cuffAt = `M${to.x - ux * 12},${to.y - uy * 12}L${to.x + ux * 3},${to.y + uy * 3}`;
  const angle = (Math.atan2(uy, ux) * 180) / Math.PI;
  return (
    <g>
      <g transform={`translate(${to.x + ux * 30} ${to.y + uy * 30}) rotate(${angle})`}>
        <path d="M-6,-20C4,-48 26,-46 24,-24" fill={skin} {...ink} />
        <ellipse rx="35" ry="29" fill={skin} {...ink} />
        <path d="M16,-8L33,-8M16,7L33,7" {...thin} />
      </g>
      <path d={d} fill="none" stroke={INK} strokeWidth={width + LINE * 2} strokeLinecap="round" />
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />
      <circle cx={from.x - Math.sign(from.x) * 12} cy={from.y - 4} r={width / 2 + 5} fill={color} />
      {cuff ? (
        <>
          <path d={cuffAt} stroke={INK} strokeWidth={width + LINE * 2} />
          <path d={cuffAt} stroke={cuff} strokeWidth={width + 2} />
        </>
      ) : null}
    </g>
  );
};

const HEAD = 'M-138,-30C-138,-152 138,-152 138,-30C138,62 92,146 0,146C-92,146 -138,62 -138,-30Z';

const Eyes: React.FC<{gap?: number; size?: number; lashes?: boolean; brow?: number; browColor?: string}> = ({
  gap = 58, size = 1, lashes = false, brow = 9, browColor = INK,
}) => {
  const {mood, blink, look} = useContext(FaceContext);
  const browShape = {
    neutral: {inner: 0, outer: 0, y: 0},
    worried: {inner: -20, outer: 12, y: -4},
    shock: {inner: -16, outer: -2, y: -24},
    happy: {inner: -4, outer: 6, y: -12},
    sly: {inner: 10, outer: -10, y: 0},
    stern: {inner: 16, outer: -8, y: 6},
  }[mood];
  return (
    <>
      {[-1, 1].map((side) => {
        const x = side * gap;
        const lifted = mood === 'sly' && side === 1 ? -20 : 0;
        const y = -48 + browShape.y + lifted;
        return (
          <g key={side}>
            <path
              d={`M${x - side * 30},${y + browShape.inner}Q${x},${y - 12} ${x + side * 32},${y + browShape.outer}`}
              fill="none"
              stroke={browColor}
              strokeWidth={brow}
              strokeLinecap="round"
            />
            {mood === 'happy' ? (
              <path d={`M${x - 26},10Q${x},-26 ${x + 26},10`} fill="none" stroke={INK} strokeWidth="10" strokeLinecap="round" />
            ) : mood === 'shock' ? (
              <>
                <ellipse cx={x} cy="4" rx={32 * size} ry={36 * size * (1 - blink * 0.9)} fill="#fff" {...ink} />
                <circle cx={x + look.x * 12} cy={4 + look.y * 12} r={blink > 0.6 ? 0 : 9} fill={INK} />
              </>
            ) : (
              <g transform={`translate(${x + look.x * 11} ${4 + look.y * 8}) scale(${size} ${size * Math.max(0.1, 1 - blink)})`}>
                <ellipse rx="17" ry={mood === 'sly' || mood === 'stern' ? 16 : 23} fill={INK} />
                <circle cx="-5" cy="-8" r="7" fill="#fff" />
                <circle cx="6" cy="8" r="3.5" fill="#fff" opacity="0.8" />
              </g>
            )}
            {mood === 'sly' || mood === 'stern' || mood === 'neutral' ? (
              <path d={`M${x - side * 25},${mood === 'neutral' ? -14 : -8}Q${x},-26 ${x + side * 29},-10`} {...thin} strokeWidth="7" />
            ) : null}
            {lashes && mood !== 'happy' ? (
              <path d={`M${x + side * 22},-12L${x + side * 38},-24M${x + side * 26},-2L${x + side * 42},-9`} {...thin} />
            ) : null}
            {mood === 'worried' ? <path d={`M${x - 20},38Q${x},46 ${x + 20},36`} {...thin} opacity="0.55" /> : null}
          </g>
        );
      })}
    </>
  );
};

const Mouth: React.FC<{y?: number; lip?: string; scale?: number}> = ({y = 84, lip, scale = 1}) => {
  const {mood, open, wide, speaking} = useContext(FaceContext);
  const curve = {neutral: 3, worried: -16, shock: -8, happy: 24, sly: 18, stern: -8}[mood];
  const line = lip ?? INK;
  if (open < 0.1) {
    if (mood === 'happy' && !speaking) {
      return (
        <g transform={`translate(0 ${y - 8}) scale(${scale})`}>
          <path d="M-46,-8Q0,6 46,-8Q36,46 0,46Q-36,46 -46,-8Z" fill="#7a1f2b" {...ink} stroke={line} />
          <path d="M-38,-3Q0,9 38,-3L33,10Q0,18 -33,10Z" fill="#fff" />
        </g>
      );
    }
    const slant = mood === 'sly' ? 14 : 0;
    return (
      <path
        d={`M${-32 * scale},${y + (curve < 0 ? 8 : 0)}Q0,${y + curve} ${32 * scale},${y - slant + (curve < 0 ? 8 : 0)}`}
        fill="none" stroke={line} strokeWidth={lip ? 12 : 9} strokeLinecap="round"
      />
    );
  }
  const w = (22 + wide * 26) * scale;
  const h = (10 + open * (58 - wide * 14)) * scale;
  const corner = mood === 'worried' || mood === 'shock' ? 7 : -7;
  const shape = `M${-w},${corner}C${-w * 0.7},${-h * 0.4} ${w * 0.7},${-h * 0.4} ${w},${corner}C${w * 0.85},${h} ${-w * 0.85},${h} ${-w},${corner}Z`;
  const teeth = Math.min(13, h * 0.32) * scale;
  return (
    <g transform={`translate(0 ${y - 6})`}>
      <path d={shape} fill="#7a1f2b" stroke={line} strokeWidth={lip ? 11 : LINE} strokeLinejoin="round" />
      <path d={`M${-w * 0.68},${-h * 0.1}Q0,${-h * 0.27} ${w * 0.68},${-h * 0.1}L${w * 0.56},${-h * 0.1 + teeth}Q0,${-h * 0.2 + teeth} ${-w * 0.56},${-h * 0.1 + teeth}Z`} fill="#fff" />
      <ellipse cy={h * 0.55} rx={w * 0.45} ry={h * 0.17} fill="#ef6f7c" />
    </g>
  );
};

const Cheeks: React.FC<{y?: number; color?: string; opacity?: number}> = ({y = 44, color = '#ff7d7d', opacity = 0.4}) => (
  <g fill={color} opacity={opacity}>
    <ellipse cx="-92" cy={y} rx="27" ry="17" />
    <ellipse cx="92" cy={y} rx="27" ry="17" />
  </g>
);

const Drop: React.FC<Point & {size?: number}> = ({x, y, size = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M0,-26C14,-6 19,2 19,11A19,19 0 0 1 -19,11C-19,2 -14,-6 0,-26Z" fill="#8fdcff" stroke="#1b6fa8" strokeWidth="5" />
    <path d="M-9,10Q-8,20 2,21" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
  </g>
);

/** Cartoon sweat that slides down the face and restarts. */
export const Sweat: React.FC<{amount: number; seed: string}> = ({amount, seed}) => {
  const frame = useCurrentFrame();
  return (
    <>
      {new Array(Math.round(amount)).fill(0).map((_, i) => {
        const period = 44 + random(`${seed}p${i}`) * 26;
        const p = ((frame + random(`${seed}o${i}`) * period) % period) / period;
        const side = i % 2 ? 1 : -1;
        return (
          <g key={i} opacity={interpolate(p, [0, 0.12, 0.82, 1], [0, 1, 1, 0])}>
            <Drop x={side * (112 + random(`${seed}x${i}`) * 34 + p * 12)} y={-92 + (i % 3) * 34 + p * p * 170} size={0.75 + random(`${seed}s${i}`) * 0.45} />
          </g>
        );
      })}
    </>
  );
};

type Look = {
  id: string;
  skin: string;
  sleeve: string;
  cuff?: string;
  shoulders?: number;
  body: React.ReactNode;
  back?: React.ReactNode;
  neckwear?: React.ReactNode;
  face: React.ReactNode;
  hat?: (lag: number) => React.ReactNode;
};

/** Shared rig: breathing, talking bob, blinking, lagging hats and arms with sleeves. */
const Rig: React.FC<ActorProps & {design: Look}> = ({
  design: c, mood = 'neutral', voice, left, right, look = {x: 0, y: 0}, sweat = 0, tilt = 0, holdLeft, holdRight,
}) => {
  const frame = useCurrentFrame();
  const {open, wide} = mouthAt(voice, frame);
  const averaged = [-4, -3, -2, -1, 0].reduce((sum, d) => sum + mouthAt(voice, frame + d).open, 0) / 5;
  const phase = random(c.id) * 6;
  const breathe = Math.sin(frame / 15 + phase);
  const sway = Math.sin(frame / 23 + phase) * 1.4 + tilt + averaged * Math.sin(frame / 4.5) * 2.4;
  const lag = Math.sin((frame - 5) / 23 + phase) * 1.4 + averaged * Math.sin((frame - 5) / 4.5) * 5;
  const headY = breathe * 3 - averaged * 12;
  const shoulders = c.shoulders ?? 128;
  const l = left ?? {x: -178, y: 440};
  const r = right ?? {x: 178, y: 440};
  const swing = breathe * 5 - averaged * 14;
  const speaking = voice !== undefined && frame >= voice.from && frame < voice.from + voice.line.speechEnd * FPS;
  const state: FaceState = {mood, open, wide, blink: blinkAt(frame, c.id), look, speaking};
  return (
    <FaceContext.Provider value={state}>
      <g transform={`translate(0 ${headY}) rotate(${sway} 0 130)`}>{c.back}</g>
      <g transform={`translate(0 ${470 - 470 * (1 + breathe * 0.006)}) scale(1 ${1 + breathe * 0.006})`}>{c.body}</g>
      <Limb from={{x: -shoulders, y: 232}} to={{x: l.x, y: l.y + swing}} bend={1} color={c.sleeve} cuff={c.cuff} skin={c.skin} />
      {holdLeft ? <g transform={`translate(${l.x} ${l.y + swing})`}>{holdLeft}</g> : null}
      <Limb from={{x: shoulders, y: 232}} to={{x: r.x, y: r.y + swing}} bend={-1} color={c.sleeve} cuff={c.cuff} skin={c.skin} />
      {holdRight ? <g transform={`translate(${r.x} ${r.y + swing})`}>{holdRight}</g> : null}
      {c.neckwear}
      <g transform={`translate(0 ${headY}) rotate(${sway} 0 130)`}>
        {c.face}
        {c.hat?.(lag)}
        <Sweat amount={sweat} seed={c.id} />
      </g>
    </FaceContext.Provider>
  );
};

const Torso: React.FC<{color: string; shade: string; children?: React.ReactNode; belly?: number}> = ({color, shade, children, belly = 0}) => {
  const d = `M-84,158C-140,170 -172,200 -174,262C${-172 - belly},360 ${-176 - belly},450 -164,540L164,540C${176 + belly},450 ${172 + belly},360 174,262C172,200 140,170 84,158Z`;
  return (
    <>
      <path d={d} fill={color} />
      <path d={`M174,262C${172 + belly},360 ${176 + belly},450 164,540L84,540C116,440 118,330 104,164C142,176 172,200 174,262Z`} fill={shade} opacity="0.55" />
      {children}
      <path d={d} fill="none" {...ink} />
    </>
  );
};

const Legs: React.FC<{color: string; shoes: string; spread?: number; width?: number}> = ({color, shoes, spread = 72, width = 104}) => (
  <>
    {[-1, 1].map((s) => (
      <g key={s}>
        <path d={`M${s * spread - 46},752C${s * spread - 60},716 ${s * spread + 60},716 ${s * spread + 46},752L${s * spread + 50},774L${s * spread - 50},774Z`} fill={shoes} {...ink} />
        <path d={`M${s * spread - width / 2},510L${s * spread + width / 2},510L${s * spread + width / 2 - 8},734L${s * spread - width / 2 + 8},734Z`} fill={color} {...ink} />
      </g>
    ))}
  </>
);

const Ears: React.FC<{skin: string}> = ({skin}) => (
  <>
    <ellipse cx="-138" cy="14" rx="22" ry="30" fill={skin} {...ink} />
    <ellipse cx="138" cy="14" rx="22" ry="30" fill={skin} {...ink} />
  </>
);

/* ------------------------------------------------------------------- Mom */

const momLook: Look = {
  id: 'mom', skin: '#f9d3b4', sleeve: '#c49a6c', cuff: '#fbf1dc',
  back: <path d="M-166,-24C-176,-196 176,-196 166,-24C176,56 166,98 132,122L-132,122C-166,98 -176,56 -166,-24Z" fill="#1f1a20" {...ink} />,
  body: (
    <>
      <Legs color="#d6ab91" shoes="#2f3247" />
      <Torso color="#c49a6c" shade="#a27a4f">
        <path d="M-164,518L164,518" stroke="#fbf1dc" strokeWidth="14" />
        <path d="M0,200L0,540" stroke="#fbf1dc" strokeWidth="16" />
        <path d="M0,200L0,540" stroke={INK} strokeWidth="4" strokeDasharray="7 7" />
        <path d="M-108,168C-120,240 -122,300 -118,372M108,168C120,240 122,300 118,372" fill="none" stroke="#f0702c" strokeWidth="20" />
        <path d="M-120,420L-60,412M120,420L60,412" {...thin} opacity="0.6" />
      </Torso>
      <path d="M-104,196C-140,150 -96,118 -72,132L0,216L72,132C96,118 140,150 104,196C70,232 24,240 0,240C-24,240 -70,232 -104,196Z" fill="#fbf1dc" {...ink} />
    </>
  ),
  neckwear: (
    <>
      <path d="M-80,128C-40,162 40,162 80,128C98,164 82,200 44,208C10,216 -40,214 -62,200C-90,184 -96,156 -80,128Z" fill="#e0246f" {...ink} />
      <path d="M-66,160C-20,184 30,184 74,156M-54,186C-20,200 20,200 52,188" {...thin} stroke="#9c0f48" />
    </>
  ),
  face: (
    <>
      <path d={HEAD} fill="#f9d3b4" {...ink} />
      <Cheeks />
      <Eyes lashes brow={8} browColor="#3a2a2a" />
      <path d="M-9,40Q0,48 10,39" {...thin} stroke="#b9774f" />
      <Mouth lip="#c92f45" y={86} scale={0.9} />
      <path d="M-148,24C-172,-60 -150,-168 -26,-176C96,-184 166,-120 150,26C132,4 126,-40 112,-74C66,-66 -6,-84 -38,-122C-58,-84 -104,-58 -120,-50C-130,-30 -134,0 -148,24Z" fill="#1f1a20" {...ink} />
      <path d="M-104,-108C-86,-136 -60,-150 -36,-152M36,-150C76,-144 106,-122 120,-94" fill="none" stroke="#6b5f73" strokeWidth="9" strokeLinecap="round" />
      <circle cx="-144" cy="50" r="7" {...thin} fill="#ffd24a" />
      <circle cx="144" cy="50" r="7" {...thin} fill="#ffd24a" />
    </>
  ),
};
export const Mom: React.FC<ActorProps> = (props) => <Rig {...props} design={momLook} />;

/* ------------------------------------------------------------------- Dad */

const dadLook: Look = {
  id: 'dad', skin: '#e8b48c', sleeve: '#7a7d36', cuff: '#666927', shoulders: 134,
  body: (
    <>
      <Legs color="#26272e" shoes="#2f3a5c" />
      <Torso color="#7a7d36" shade="#5a5d22" belly={16}>
        <path d="M-112,166C-126,250 -124,330 -112,420M112,166C126,250 124,330 112,420" fill="none" stroke="#232b47" strokeWidth="36" />
        <path d="M0,190L0,330" stroke={INK} strokeWidth="12" />
        <path d="M0,190L0,326" stroke="#c9cbb0" strokeWidth="4" strokeDasharray="6 6" />
        <path d="M-7,326L7,326L5,350L-5,350Z" {...thin} fill="#dadcc6" />
        <path d="M-160,508L160,508" stroke="#5a5d22" strokeWidth="8" />
      </Torso>
    </>
  ),
  neckwear: (
    <>
      <path d="M-88,122C-40,160 40,160 88,122C110,160 92,196 40,206L-20,232L-50,200C-92,188 -106,156 -88,122Z" fill="#b98468" {...ink} />
      <g fill="none" stroke="#f3e2c8" strokeWidth="6" strokeLinecap="round">
        <path d="M-66,158q12,-14 22,0t-10,14M-14,176q12,-14 22,0t-10,14M44,164q12,-14 22,0t-10,14" />
      </g>
    </>
  ),
  face: (
    <>
      <Ears skin="#e8b48c" />
      <path d={HEAD} fill="#e8b48c" {...ink} />
      <path d="M-128,34C-112,104 -66,142 0,142C66,142 112,104 128,34C104,66 72,58 44,56C20,54 -20,54 -44,56C-72,58 -104,66 -128,34Z" fill="#6d5a52" opacity="0.24" />
      <path d="M-134,-60L-134,4L-116,-6L-112,-60ZM134,-60L134,4L116,-6L112,-60Z" fill="#5b565c" />
      <Cheeks y={38} opacity={0.28} />
      <Eyes size={0.86} brow={13} browColor="#3b3337" />
      <path d="M-82,40Q-60,50 -38,40M82,40Q60,50 38,40" {...thin} stroke="#a86c47" />
      <path d="M-20,42C-26,58 26,58 20,42" {...thin} stroke="#a86c47" strokeWidth="6" />
      <path d="M-58,62Q-70,78 -62,96M58,62Q70,78 62,96" {...thin} stroke="#a86c47" />
      <Mouth y={92} />
    </>
  ),
  hat: (lag) => (
    <g transform={`rotate(${lag * 0.5} 0 -80)`}>
      <path d="M-122,-82C-120,-204 -70,-218 0,-218C70,-218 120,-204 122,-82Z" fill="#b3203c" {...ink} />
      <path d="M-128,-100C-70,-74 70,-74 128,-100C170,-88 206,-60 214,-22C140,-66 -140,-66 -214,-22C-206,-60 -170,-88 -128,-100Z" fill="#c92a48" {...ink} />
      <path d="M-116,-116C-60,-94 60,-94 116,-116" {...thin} stroke="#7d1027" />
      <path d="M-176,-58C-90,-86 90,-86 176,-58" {...thin} stroke="#7d1027" strokeDasharray="10 9" />
      <path d="M-30,-160q10,-22 20,0t20,0t20,0" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" />
    </g>
  ),
};
export const Dad: React.FC<ActorProps> = (props) => <Rig {...props} design={dadLook} />;

/* ------------------------------------------------------------------- Son */

const sonLook: Look = {
  id: 'son', skin: '#fbdcc3', sleeve: '#b28a5c', cuff: '#8f6b42', shoulders: 136,
  body: (
    <>
      <Legs color="#34343c" shoes="#17171b" width={122} />
      <Torso color="#b28a5c" shade="#8a673f">
        <path d="M-46,160L46,160L36,540L-36,540Z" fill="#101014" />
        <path d="M-50,164L-34,540M50,164L34,540" stroke="#c9ccd6" strokeWidth="7" strokeDasharray="9 5" />
        <path d="M-146,300L-70,316M146,300L70,316" stroke="#c9ccd6" strokeWidth="7" strokeLinecap="round" />
        <path d="M-142,214C-150,250 -152,290 -148,330M-112,190C-122,206 -126,220 -128,236" fill="none" stroke="#d9b88d" strokeWidth="10" strokeLinecap="round" />
      </Torso>
      <path d="M-46,160L-120,170L-74,262L-44,214ZM46,160L120,170L74,262L44,214Z" fill="#c39a6b" {...ink} />
    </>
  ),
  neckwear: (
    <>
      <path d="M-100,106C-128,150 -92,204 -30,214L0,196L30,214C92,204 128,150 100,106C60,150 -60,150 -100,106Z" fill="#17171c" {...ink} />
      <path d="M-26,206L-28,286M26,206L28,286" stroke="#4a4a55" strokeWidth="9" strokeLinecap="round" />
    </>
  ),
  face: (
    <>
      <Ears skin="#fbdcc3" />
      <circle cx="-142" cy="42" r="8" {...thin} fill="#dfe4ee" />
      <path d={HEAD} fill="#fbdcc3" {...ink} />
      <path d="M-139,-10C-146,-70 -130,-110 -104,-122L-104,-54C-116,-44 -128,-28 -139,-10ZM139,-10C146,-70 130,-110 104,-122L104,-54C116,-44 128,-28 139,-10Z" fill="#4d474d" />
      <Cheeks opacity={0.32} />
      <Eyes size={0.94} brow={14} browColor="#262024" />
      <path d="M-10,42Q2,52 14,40" {...thin} stroke="#c98a68" strokeWidth="6" />
      <g fill="#fff" fillOpacity="0.16" stroke="#17141a" strokeWidth="11" strokeLinejoin="round">
        <path d="M-104,-22C-104,-34 -22,-38 -18,-24C-14,16 -28,46 -58,46C-90,46 -104,20 -104,-22ZM104,-22C104,-34 22,-38 18,-24C14,16 28,46 58,46C90,46 104,20 104,-22Z" />
        <path d="M-18,-16Q0,-28 18,-16M-104,-20L-134,-14M104,-20L134,-14" fill="none" />
      </g>
      <Mouth y={88} scale={0.92} />
    </>
  ),
  hat: (lag) => (
    <g transform={`rotate(${lag * 0.3} 0 -80)`}>
      <path d="M-134,-66C-164,-120 -146,-160 -166,-178C-130,-176 -112,-192 -96,-214C-78,-196 -58,-204 -34,-226C-18,-204 12,-206 44,-222C52,-200 84,-196 116,-200C110,-180 140,-166 164,-158C146,-140 158,-104 134,-62C126,-84 112,-98 98,-104C86,-84 62,-78 46,-76C50,-90 48,-100 44,-108C22,-82 -14,-70 -44,-72C-34,-86 -34,-98 -36,-108C-62,-78 -108,-84 -134,-66Z" fill="#1c181d" {...ink} />
      <path d="M-104,-150C-84,-164 -62,-170 -44,-170M34,-174C66,-172 92,-162 110,-146" fill="none" stroke="#6a616e" strokeWidth="9" strokeLinecap="round" />
    </g>
  ),
};
export const Son: React.FC<ActorProps> = (props) => <Rig {...props} design={sonLook} />;

/* ----------------------------------------------------------------- Santa */

const santaLook: Look = {
  id: 'santa', skin: '#ffcfae', sleeve: '#e32636', cuff: '#fff', shoulders: 150,
  body: (
    <>
      {[-1, 1].map((s) => (
        <g key={s}>
          <path d={`M${s * 78 - 30},600L${s * 78 + 30},600L${s * 78 + 24},742L${s * 78 - 24},742Z`} fill="#ffcfae" {...ink} />
          <path d={`M${s * 82 - 56},770C${s * 82 - 60},728 ${s * 82 + 60},728 ${s * 82 + 56},770Z`} fill="#ffcfae" {...ink} />
          <path d={`M${s * 82 - 62},768L${s * 82 + 62},768L${s * 82 + 58},786L${s * 82 - 58},786Z`} fill="#2e7de0" {...ink} />
          <path d={`M${s * 82 - 40},766L${s * 82},738L${s * 82 + 40},766`} fill="none" stroke="#2e7de0" strokeWidth="11" />
          <path d={`M${s * 82 - 76},500L${s * 82 + 76},500L${s * 82 + 62},640L${s * 82 - 62},640Z`} fill="#e32636" {...ink} />
          <path d={`M${s * 82 - 68},624L${s * 82 + 68},624L${s * 82 + 66},652L${s * 82 - 66},652Z`} fill="#fff" {...ink} />
        </g>
      ))}
      <path d="M-96,158C-160,172 -192,210 -204,290C-222,390 -206,500 -158,548L158,548C206,500 222,390 204,290C192,210 160,172 96,158Z" fill="#fff7ea" {...ink} />
      <path d="M-60,440Q0,470 60,440" {...thin} opacity="0.4" />
      <path d="M-96,158C-160,172 -192,210 -204,290C-222,390 -206,500 -158,548L-86,548C-124,440 -112,280 -60,170ZM96,158C160,172 192,210 204,290C222,390 206,500 158,548L86,548C124,440 112,280 60,170Z" fill="#e32636" {...ink} />
      <path d="M-60,170C-112,280 -124,440 -86,548M60,170C112,280 124,440 86,548" fill="none" stroke="#fff" strokeWidth="24" />
      <path d="M-196,476C-120,512 120,512 196,476L190,526C120,558 -120,558 -190,526Z" fill="#3f77c9" {...ink} />
      <path d="M-160,494L-156,540M-110,504L-108,548M-56,510L-54,554M0,512L0,556M56,510L54,554M110,504L108,548M160,494L156,540" stroke="#fff" strokeWidth="7" />
      <path d="M-194,500C-120,534 120,534 194,500" fill="none" stroke="#e83b4b" strokeWidth="8" />
      <path d="M96,520L74,620L104,606L124,628L132,524Z" fill="#3f77c9" {...ink} />
      <path d="M84,580L128,582" stroke="#fff" strokeWidth="7" />
    </>
  ),
  face: (
    <>
      <Ears skin="#ffcfae" />
      <path d={HEAD} fill="#ffcfae" {...ink} />
      <Cheeks y={34} color="#ff4d4d" opacity={0.5} />
      <path d="M-142,-34C-172,20 -166,96 -128,136C-122,186 -76,204 -56,196C-34,226 34,226 56,196C76,204 122,186 128,136C166,96 172,20 142,-34C136,14 108,44 76,46C46,34 -46,34 -76,46C-108,44 -136,14 -142,-34Z" fill="#fff" {...ink} />
      <path d="M-104,112Q-92,150 -62,158M104,112Q92,150 62,158M-22,176Q0,190 22,176" {...thin} stroke="#b9c3d6" strokeWidth="6" />
      <Mouth y={94} />
      <path d="M0,46C-22,30 -62,34 -92,66C-60,82 -22,78 0,62C22,78 60,82 92,66C62,34 22,30 0,46Z" fill="#fff" {...ink} />
      <ellipse cy="34" rx="27" ry="22" fill="#ff6f61" {...ink} />
      <circle cx="-9" cy="27" r="6" fill="#fff" opacity="0.8" />
      <Eyes gap={56} brow={16} browColor="#fff" />
    </>
  ),
  hat: (lag) => (
    <>
      <path d="M-132,-92C-116,-206 -20,-252 70,-222C150,-196 190,-130 196,-60C160,-104 134,-108 126,-86Z" fill="#e32636" {...ink} />
      <path d="M40,-214C84,-190 116,-150 126,-96" {...thin} stroke="#96101f" />
      <g transform={`rotate(${lag * 5} 170 -120)`}>
        <circle cx="198" cy="-40" r="36" fill="#fff" {...ink} />
      </g>
      <rect x="-156" y="-134" width="312" height="58" rx="29" fill="#fff" {...ink} />
    </>
  ),
};
export const Santa: React.FC<ActorProps> = (props) => <Rig {...props} design={santaLook} />;

export const StickyNote: React.FC = () => (
  <g transform="translate(10 -46) rotate(-8)">
    <path d="M-62,-62L62,-62L62,44L40,64L-62,64Z" fill="#ffe45c" {...ink} />
    <path d="M62,44L40,44L40,64Z" fill="#e0b92c" {...ink} strokeWidth="5" />
    <path d="M-42,-32L40,-32M-42,-6L40,-6M-42,20L16,20" stroke="#5a4a12" strokeWidth="7" strokeLinecap="round" />
  </g>
);

export const ReportStack: React.FC = () => (
  <g transform="translate(0 -40)">
    {[0, 1, 2, 3].map((i) => (
      <g key={i} transform={`translate(${(i % 2) * 8 - 4} ${-i * 26})`}>
        <path d="M-104,-16L104,-16L104,12L-104,12Z" fill={['#3aa0ff', '#ffffff', '#ffd600', '#ffffff'][i]} {...ink} />
      </g>
    ))}
    <g transform="translate(0 -166)">
      <path d="M-78,-84L78,-84L78,72L-78,72Z" fill="#fff" {...ink} />
      <path d="M-50,-50L50,-50M-50,-24L50,-24" stroke="#8993a8" strokeWidth="9" strokeLinecap="round" />
      <path d="M-34,22L-8,46L40,-2" fill="none" stroke="#1fae63" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  </g>
);
