import {AbsoluteFill, interpolate, interpolateColors, random, useCurrentFrame} from 'remotion';
import {KANIT} from '../fonts';
import {Son} from './Characters';

const INK = '#2b1a1c';
const ink = {stroke: INK, strokeWidth: 8, strokeLinejoin: 'round', strokeLinecap: 'round'} as const;
const BULBS = ['#ff4d5e', '#ffd84a', '#4ad7ff', '#ff8ad8', '#7dff8a'];

const Tree: React.FC<{light: number}> = ({light}) => {
  const frame = useCurrentFrame();
  const tiers = [
    {y: 0, w: 120, h: 190}, {y: 120, w: 170, h: 210}, {y: 260, w: 220, h: 230},
  ];
  return (
    <g>
      <rect x="-32" y="470" width="64" height="120" fill="#6b3f22" {...ink} />
      <path d="M-86,560L86,560L66,660L-66,660Z" fill="#c23b32" {...ink} />
      {[...tiers].reverse().map((t) => (
        <path
          key={t.y}
          d={`M0,${t.y}C${t.w * 0.35},${t.y + t.h * 0.55} ${t.w * 0.7},${t.y + t.h * 0.85} ${t.w},${t.y + t.h}Q${t.w * 0.5},${t.y + t.h + 34} 0,${t.y + t.h + 14}Q${-t.w * 0.5},${t.y + t.h + 34} ${-t.w},${t.y + t.h}C${-t.w * 0.7},${t.y + t.h * 0.85} ${-t.w * 0.35},${t.y + t.h * 0.55} 0,${t.y}Z`}
          fill={interpolateColors(light, [0, 1], ['#14543f', '#22965f'])}
          {...ink}
        />
      ))}
      {new Array(17).fill(0).map((_, i) => {
        const row = Math.floor(i / 3);
        const y = 110 + row * 68;
        const x = ((i % 3) - 1) * (34 + row * 25) + (row % 2) * 16;
        const on = Math.floor(frame / 11 + i * 1.7) % 3 !== 0;
        const color = BULBS[i % BULBS.length];
        return (
          <g key={i}>
            {on ? <circle cx={x} cy={y} r="34" fill={color} opacity="0.28" /> : null}
            <circle cx={x} cy={y} r="13" fill={on ? color : '#53606b'} stroke={INK} strokeWidth="5" />
          </g>
        );
      })}
      <g transform={`translate(0 -14) rotate(${Math.sin(frame / 18) * 5})`}>
        <circle r="74" fill="#ffe27a" opacity={0.25 + 0.12 * Math.sin(frame / 8)} />
        <path d="M0,-52L15,-17L52,-14L24,11L33,48L0,28L-33,48L-24,11L-52,-14L-15,-17Z" fill="#ffd600" {...ink} />
      </g>
    </g>
  );
};

/** Teak living room of a Thai house. `light` goes from 0 (gloomy night) to 1 (party). */
export const LivingRoom: React.FC<{light?: number; tree?: boolean}> = ({light = 0, tree = true}) => {
  const frame = useCurrentFrame();
  const mix = (night: string, warm: string) => interpolateColors(light, [0, 1], [night, warm]);
  return (
    <AbsoluteFill>
      <svg viewBox="0 0 1080 1920">
        <rect width="1080" height="1920" fill={mix('#2a2447', '#f2b26b')} />
        {new Array(10).fill(0).map((_, i) => (
          <g key={i}>
            <rect x={i * 108} width="104" height="1290" fill={i % 2 ? mix('#322a52', '#f7bd79') : mix('#2d264b', '#f0ac63')} />
            <path d={`M${i * 108 + 30 + random(`g${i}`) * 40},${120 + random(`h${i}`) * 700}q14,90 0,190`} fill="none" stroke={mix('#241e40', '#dd9550')} strokeWidth="5" />
          </g>
        ))}
        <rect y="1230" width="1080" height="70" fill={mix('#1d1836', '#a8622f')} {...ink} />
        <rect y="1300" width="1080" height="620" fill={mix('#1a1530', '#c98247')} />
        {[1390, 1500, 1640, 1800].map((y) => <path key={y} d={`M0,${y}L1080,${y}`} stroke={mix('#120e24', '#a8622f')} strokeWidth="6" />)}

        {/* Window: moon and coconut palms, because it is Christmas in Thailand */}
        <g transform="translate(56 330)">
          <rect x="-22" y="-22" width="364" height="464" rx="8" fill={mix('#4a3560', '#8a4a22')} {...ink} />
          <rect width="320" height="420" fill={mix('#14215c', '#2b3f94')} />
          <circle cx="232" cy="96" r="78" fill="#fff6c8" opacity="0.14" />
          <circle cx="232" cy="96" r="48" fill="#fff3b8" />
          {new Array(12).fill(0).map((_, i) => (
            <circle key={i} cx={20 + random(`sx${i}`) * 280} cy={20 + random(`sy${i}`) * 220} r="4" fill="#fff" opacity={0.4 + 0.5 * Math.abs(Math.sin(frame / 20 + i))} />
          ))}
          <g transform={`rotate(${Math.sin(frame / 34) * 2} 84 420)`}>
            <path d="M70,420Q92,300 84,206L100,206Q112,300 100,420Z" fill="#0a1236" />
            {[-160, -120, -60, -20, 25, 155].map((a) => (
              <path key={a} d="M0,0Q56,-34 118,14Q58,-4 0,10Z" fill="#0a1236" transform={`translate(92 206) rotate(${a})`} />
            ))}
          </g>
          <path d="M160,0L160,420M0,210L320,210" stroke={mix('#4a3560', '#8a4a22')} strokeWidth="18" />
          <rect width="320" height="420" fill="none" {...ink} />
        </g>

        {/* Clock */}
        <g transform="translate(560 330)">
          <circle r="86" fill={mix('#c9c3dc', '#fff8e8')} {...ink} strokeWidth="12" />
          {new Array(12).fill(0).map((_, i) => <path key={i} d="M0,-70L0,-58" stroke={INK} strokeWidth="6" transform={`rotate(${i * 30})`} />)}
          <path d="M0,0L0,-38" {...ink} strokeWidth="11" transform="rotate(245)" />
          <path d="M0,0L0,-56" {...ink} transform="rotate(62)" />
          <path d="M0,12L0,-62" stroke="#e0263a" strokeWidth="4" transform={`rotate(${Math.floor(frame / 30) * 6})`} />
          <circle r="8" fill={INK} />
        </g>

        {tree ? <g transform="translate(860 560) scale(1.02)"><Tree light={light} /></g> : null}

        {/* Garland */}
        <path d="M-10,110Q180,250 360,130T720,130T1090,110" fill="none" stroke={mix('#0f4434', '#1f8a56')} strokeWidth="26" strokeLinecap="round" />
        {new Array(13).fill(0).map((_, i) => (
          <circle key={i} cx={30 + i * 86} cy={150 + Math.sin(i * 1.75) * 34} r="15" fill={Math.floor(frame / 9 + i) % 2 ? BULBS[i % 5] : '#59506e'} stroke={INK} strokeWidth="5" />
        ))}
      </svg>
    </AbsoluteFill>
  );
};

/** Dinner going cold under a Thai food cover. Sits in front of the seated parents. */
export const DinnerTable: React.FC<{light?: number; y?: number}> = ({light = 0, y = 1390}) => {
  const mix = (night: string, warm: string) => interpolateColors(light, [0, 1], [night, warm]);
  return (
    <AbsoluteFill>
      <svg viewBox="0 0 1080 1920">
        <g transform={`translate(0 ${y})`}>
          <path d="M-20,70L1100,70L1100,560L-20,560Z" fill={mix('#5b2540', '#d8393f')} {...ink} />
          {new Array(12).fill(0).map((_, i) => <path key={i} d={`M${i * 100},70L${i * 100 - 14},560`} stroke={mix('#73304f', '#f3efe2')} strokeWidth="12" opacity="0.6" />)}
          <path d="M-20,0L1100,0L1100,84Q1050,124 1000,84T900,84T800,84T700,84T600,84T500,84T400,84T300,84T200,84T100,84T0,84L-20,84Z" fill={mix('#a99cc0', '#fff8ea')} {...ink} />
          <ellipse cx="540" cy="40" rx="236" ry="30" fill={INK} opacity="0.25" />
          <path d="M322,30C330,-120 440,-176 540,-176C640,-176 750,-120 758,30Q540,66 322,30Z" fill={mix('#4b86b8', '#58c1ec')} {...ink} />
          <path d="M392,38C400,-96 480,-160 540,-176C600,-160 680,-96 688,38M540,-176L540,48M340,-50Q540,-14 740,-50M400,-122Q540,-96 680,-122" fill="none" stroke="#fff" strokeWidth="7" opacity="0.55" />
          <circle cx="540" cy="-190" r="20" fill="#ff6f91" {...ink} />
          {[170, 910].map((x) => (
            <g key={x} transform={`translate(${x} 24)`}>
              <path d="M-80,-40L80,-40C76,10 40,30 0,30C-40,30 -76,10 -80,-40Z" fill={mix('#8fa3d8', '#eaf2ff')} {...ink} />
              <path d="M-72,-42C-50,-92 50,-92 72,-42Z" fill={mix('#c8c4dc', '#fff')} {...ink} />
              <path d="M-78,-14Q0,6 78,-14" fill="none" stroke="#3a64c4" strokeWidth="8" />
            </g>
          ))}
        </g>
      </svg>
    </AbsoluteFill>
  );
};

/** Front door of the house. `open` slides from 0 (shut) to 1. */
export const FrontDoor: React.FC<{open?: number}> = ({open = 1}) => {
  const frame = useCurrentFrame();
  const swing = 1 - open * 0.8;
  return (
    <AbsoluteFill>
      <svg viewBox="0 0 1080 1920">
        <rect width="1080" height="1920" fill="#efc88a" />
        {new Array(15).fill(0).map((_, i) => <path key={i} d={`M0,${i * 104}L1080,${i * 104}`} stroke="#d9a964" strokeWidth="7" />)}
        <rect y="1500" width="1080" height="420" fill="#b5623c" />
        {[1580, 1690, 1820].map((y) => <path key={y} d={`M0,${y}L1080,${y}`} stroke="#8f4829" strokeWidth="7" />)}
        <path d="M0,1500L1080,1500" {...ink} />

        <rect x="170" y="250" width="740" height="1258" fill="#7a3f1f" {...ink} />
        <rect x="216" y="296" width="648" height="1212" fill="#16245e" {...ink} />
        <circle cx="720" cy="470" r="110" fill="#fff6c8" opacity="0.14" />
        <circle cx="720" cy="470" r="66" fill="#fff3b8" />
        {new Array(24).fill(0).map((_, i) => (
          <circle key={i} cx={236 + random(`dx${i}`) * 610} cy={320 + random(`dy${i}`) * 620} r="5" fill="#fff" opacity={0.35 + 0.6 * Math.abs(Math.sin(frame / 17 + i))} />
        ))}
        <path d="M216,1230Q330,1130 470,1200T760,1170T864,1210L864,1508L216,1508Z" fill="#0b1540" />
        {[['translate(216 0)', 1], ['translate(864 0) scale(-1 1)', -1]].map(([transform, key]) => (
          <g key={key} transform={transform as string}>
            <g transform={`scale(${swing} 1)`}>
              <rect y="296" width="324" height="1212" fill="#a8592b" {...ink} />
              <rect x="44" y="350" width="236" height="470" fill="#8c4520" {...ink} />
              <rect x="44" y="890" width="236" height="540" fill="#8c4520" {...ink} />
              <circle cx="292" cy="880" r="18" fill="#ffd24a" {...ink} />
            </g>
          </g>
        ))}

        {/* Wreath, house number, thermometer and a gecko */}
        <g transform="translate(540 160)">
          <circle r="74" fill="none" stroke={INK} strokeWidth="52" />
          <circle r="74" fill="none" stroke="#23905a" strokeWidth="38" />
          {[0, 60, 120, 180, 240, 300].map((a) => <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 74} cy={Math.sin((a * Math.PI) / 180) * 74} r="11" fill="#ff4d5e" />)}
          <path d="M0,74L-52,46L-48,104ZM0,74L52,46L48,104Z" fill="#e32636" {...ink} />
        </g>
        <g transform="translate(990 620)">
          <rect x="-56" y="-190" width="112" height="330" rx="18" fill="#fff" {...ink} />
          <rect x="-13" y="-160" width="26" height="190" rx="13" fill="#e8ecf4" {...ink} strokeWidth="5" />
          <rect x="-8" y={-140} width="16" height="190" rx="8" fill="#ff3b3b" />
          <circle cy="46" r="26" fill="#ff3b3b" {...ink} strokeWidth="5" />
          <text y="122" textAnchor="middle" fontFamily={KANIT} fontWeight="900" fontSize="44" fill="#e32636">38°</text>
        </g>
        <g transform={`translate(92 ${520 - interpolate(frame % 160, [0, 60, 80, 160], [0, 0, 60, 60])}) rotate(${Math.sin(frame / 5) * 3})`}>
          <path d="M0,-60C24,-60 24,-30 14,-16C30,10 18,50 6,64Q14,110 -14,132Q0,100 -6,64C-18,50 -30,10 -14,-16C-24,-30 -24,-60 0,-60Z" fill="#c9b98f" {...ink} strokeWidth="6" />
          <path d="M-16,-4L-44,-22M16,-4L44,-22M-16,40L-42,60M16,40L42,60" {...ink} strokeWidth="8" />
          <circle cx="-9" cy="-44" r="5" fill={INK} /><circle cx="9" cy="-44" r="5" fill={INK} />
        </g>
      </svg>
    </AbsoluteFill>
  );
};

const CODE = ['const love = "พ่อกับแม่";', 'while (!done) { fix(bug); }', 'git push --please', 'npm run intern-report', 'if (hungry) goHome();', 'TypeError: ง่วงนอน', 'return รายงานสหกิจ;'];

const Bug: React.FC<{seed: number}> = ({seed}) => {
  const frame = useCurrentFrame() + seed * 37;
  const x = 90 + ((frame * (3.2 + seed * 0.7) + seed * 190) % 860);
  const y = 130 + seed * 92 + Math.sin(frame / 7 + seed) * 26;
  const leg = Math.sin(frame * 1.3) * 7;
  return (
    <g transform={`translate(${x} ${y}) rotate(${90 + Math.cos(frame / 7 + seed) * 18})`}>
      <path d={`M-20,-14L-42,${-24 + leg}M-22,4L-46,${4 - leg}M-20,20L-42,${32 + leg}M20,-14L42,${-24 - leg}M22,4L46,${4 + leg}M20,20L42,${32 - leg}`} {...ink} strokeWidth="6" />
      <ellipse rx="26" ry="34" fill="#ff4b4b" {...ink} strokeWidth="6" />
      <circle cy="-34" r="17" fill={INK} />
      <path d="M0,-30L0,34" {...ink} strokeWidth="5" />
      <circle cx="-11" cy="0" r="6" fill={INK} /><circle cx="11" cy="8" r="6" fill={INK} />
    </g>
  );
};

/** The son's desk at 3 a.m.: a wall of code, live bugs and too much coffee. */
export const CodingDesk: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <svg viewBox="0 0 1000 900" width="100%" height="100%">
      <rect width="1000" height="900" fill="#0d1430" />
      <rect x="50" y="46" width="900" height="560" rx="22" fill="#131d44" {...ink} />
      <rect x="50" y="46" width="900" height="52" rx="22" fill="#26336b" {...ink} />
      {['#ff5f57', '#febc2e', '#28c840'].map((c, i) => <circle key={c} cx={88 + i * 34} cy="72" r="10" fill={c} />)}
      {CODE.map((text, i) => {
        const shown = Math.max(0, Math.min(text.length, Math.floor((frame - i * 5) * 1.6)));
        return (
          <text key={text} x="90" y={160 + i * 62} fontFamily={`monospace, ${KANIT}`} fontWeight="800" fontSize="38" fill={text.startsWith('Type') ? '#ff6b6b' : i % 2 ? '#7de3ff' : '#9dff9a'}>
            {text.slice(0, shown)}
          </text>
        );
      })}
      <g transform="translate(560 470) scale(0.86)">
        <Son mood="worried" left={{x: -120, y: 330 + Math.sin(frame * 1.5) * 12}} right={{x: 120, y: 330 + Math.cos(frame * 1.7) * 12}} sweat={4} look={{x: Math.sin(frame / 9), y: 0.6}} />
      </g>
      {[0, 1, 2, 3].map((i) => <Bug key={i} seed={i} />)}
      <path d="M-10,800L1010,800L1010,910L-10,910Z" fill="#8a4b26" {...ink} />
      <path d="M400,706L720,706L744,806L376,806Z" fill="#aab4c8" {...ink} />
      <circle cx="560" cy="756" r="17" fill="#fff" />
      <g transform="translate(180 744)">
        <path d="M-52,-46L52,-46L42,62L-42,62Z" fill="#fff" {...ink} />
        <path d="M50,-26C92,-26 92,30 46,30" fill="none" {...ink} strokeWidth="12" />
        <path d={`M-18,-64q${Math.sin(frame / 8) * 14},-24 0,-48M18,-64q${Math.cos(frame / 8) * 14},-24 0,-48`} fill="none" stroke="#fff" strokeWidth="7" opacity="0.6" strokeLinecap="round" />
      </g>
      <g transform="translate(866 752)">
        <path d="M-44,-60L44,-60L34,54L-34,54Z" fill="#ffb03a" {...ink} />
        <text y="12" textAnchor="middle" fontFamily={KANIT} fontWeight="900" fontSize="27" fill={INK}>บะหมี่</text>
      </g>
    </svg>
  );
};
