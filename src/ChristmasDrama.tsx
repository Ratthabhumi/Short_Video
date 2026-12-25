import {Audio} from '@remotion/media';
import {AbsoluteFill, Img, interpolate, random, Sequence, Series, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {CodingDesk, DinnerTable, FrontDoor, LivingRoom} from './components/Backgrounds';
import {ActorProps, Dad, Mom, ReportStack, Santa, Son, StickyNote, Sweat} from './components/Characters';
import {
  Camera, Confetti, easeInOut, Flash, Letterbox, Lightning, Snow, SpeedLines, Spotlight, Sunburst, useShake, useSnap, Vignette,
} from './components/DramaEffects';
import {DramaText, Subtitle} from './components/Subtitle';
import './fonts';
import {Assets, buildTimeline, DramaProps, Line, Manifest, sec, Timeline} from './timeline';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

type SceneProps = {m: Manifest; t: Timeline; assets: Assets};

const Voice: React.FC<{line: Line; from: number}> = ({line, from}) => (
  <Sequence from={from} layout="none"><Audio src={staticFile(line.file)} /></Sequence>
);

const Sfx: React.FC<{name: string; at: number; volume?: number}> = ({name, at, volume = 0.8}) => (
  <Sequence from={at} layout="none"><Audio src={staticFile(`audio/${name}.wav`)} volume={volume} /></Sequence>
);

const Actor: React.FC<ActorProps & {who: React.FC<ActorProps>; x: number; y: number; scale?: number; flip?: boolean}> = ({
  who: Who, x, y, scale = 1, flip = false, ...props
}) => (
  <AbsoluteFill>
    <svg viewBox="0 0 1080 1920">
      <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`}><Who {...props} /></g>
    </svg>
  </AbsoluteFill>
);

/* ---------------------------------------------- Real-photo smash cuts */

type Person = 'mom' | 'dad' | 'son';

/** Size of each sticker, where the face is inside it (image pixels), and how to frame
 *  it on screen so that the edges of the photo stay outside the picture. */
const FACES: Record<Person, {w: number; x: number; y: number; r: number; cx: number; cy: number; radius: number}> = {
  mom: {w: 671, x: 424, y: 336, r: 232, cx: 690, cy: 1240, radius: 420},
  dad: {w: 1160, x: 496, y: 206, r: 134, cx: 540, cy: 760, radius: 235},
  son: {w: 921, x: 518, y: 483, r: 366, cx: 540, cy: 850, radius: 535},
};
const DRAWN = {mom: Mom, dad: Dad, son: Son};

/** The person's own photo as a die-cut sticker, placed by the position of the face.
 *  Falls back to the drawn character when the photo is not on this computer. */
const Sticker: React.FC<{who: Person; assets: Assets; cx: number; cy: number; radius: number}> = ({who, assets, cx, cy, radius}) => {
  const src = assets[who];
  const face = FACES[who];
  const k = radius / face.r;
  return src ? (
    <Img src={staticFile(src)} style={{position: 'absolute', width: face.w * k, maxWidth: 'none', left: cx - face.x * k, top: cy - face.y * k}} />
  ) : (
    <Actor who={DRAWN[who]} x={cx} y={cy} scale={radius / 150} mood="happy" />
  );
};

const FaceShot: React.FC<{who: Person; assets: Assets; background: [string, string]; sweat?: number}> = ({
  who, assets, background, sweat = 0,
}) => {
  const snap = useSnap(0, 300);
  const frame = useCurrentFrame();
  const shake = useShake([0], 30);
  const {cx, cy, radius} = FACES[who];
  // Slams in from too close. It never goes below 1, which would show the photo's edges.
  const zoom = Math.max(1.03, interpolate(snap, [0, 1], [1.7, 1.03])) + frame * 0.0022;
  return (
    <AbsoluteFill>
      <Sunburst a={background[0]} b={background[1]} cy={cy} speed={0.7} />
      <Camera zoom={zoom} {...shake} origin={`${(cx / 1080) * 100}% ${(cy / 1920) * 100}%`}>
        <Sticker who={who} assets={assets} cx={cx} cy={cy} radius={radius} />
        {sweat ? (
          <AbsoluteFill>
            <svg viewBox="0 0 1080 1920">
              <g transform={`translate(${cx} ${cy}) scale(${radius / 135})`}><Sweat amount={sweat} seed={who} /></g>
            </svg>
          </AbsoluteFill>
        ) : null}
      </Camera>
      <SpeedLines inner={700} count={56} cx={cx} cy={cy - 60} />
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------- Cover */

const Ribbon: React.FC<{text: string}> = ({text}) => (
  <div style={{position: 'relative', padding: '4px 54px 8px', background: '#ffd600', border: '9px solid #2b1a1c', borderRadius: 22, transform: 'rotate(-3deg)', boxShadow: '0 12px 0 rgba(43,26,28,0.45)'}}>
    <DramaText text={text} size={62} color="#b3122c" stroke={0} style={{textShadow: 'none'}} />
  </div>
);

const Star: React.FC<{x: number; y: number; size: number; phase: number}> = ({x, y, size, phase}) => {
  const frame = useCurrentFrame();
  const s = size * (0.85 + 0.2 * Math.sin(frame / 5 + phase));
  return <path d="M0,-50Q6,-6 50,0Q6,6 0,50Q-6,6 -50,0Q-6,-6 0,-50Z" fill="#fff6b8" stroke="#2b1a1c" strokeWidth="6" transform={`translate(${x} ${y}) scale(${s})`} />;
};

const INK = '#2b1a1c';
const BULBS = ['#ff4d5e', '#ffd24a', '#4fd18b', '#5cc3ff'];

/** String of lights across the top. The bulbs take turns to glow. */
const Garland: React.FC = () => {
  const frame = useCurrentFrame();
  const sag = (x: number) => 14 + 40 * Math.sin((((x + 60) % 400) / 400) * Math.PI);
  return (
    <g>
      <path d={`M-20,${sag(-20)}${new Array(57).fill(0).map((_, i) => `L${i * 20 - 20},${sag(i * 20 - 20)}`).join('')}`} fill="none" stroke="#123f2c" strokeWidth="9" />
      {new Array(14).fill(0).map((_, i) => {
        const x = 20 + i * 80;
        const color = BULBS[i % BULBS.length];
        return (
          <g key={x} transform={`translate(${x} ${sag(x) + 8})`}>
            <circle cy="24" r="40" fill={color} opacity={0.22 + 0.16 * Math.sin(frame / 6 + i * 2)} />
            <rect x="-9" y="-6" width="18" height="16" rx="4" fill="#123f2c" />
            <path d="M0,50C-20,38 -18,10 0,8C18,10 20,38 0,50Z" fill={color} stroke={INK} strokeWidth="5" />
          </g>
        );
      })}
    </g>
  );
};

const House: React.FC<{x: number; y: number; scale: number; wall: string}> = ({x, y, scale, wall}) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`} stroke="#0c1236" strokeWidth="7" strokeLinejoin="round">
    <rect x="-110" y="-130" width="220" height="190" fill={wall} />
    <path d="M-140,-120L0,-240L140,-120Z" fill="#fff" />
    {[-52, 52].map((at) => <rect key={at} x={at - 28} y="-86" width="56" height="62" rx="6" fill="#ffd977" />)}
  </g>
);

/** Poster and opening shot, drawn entirely in code with the cast of the story.
 *  Everything is already in place on frame 0, which apps use as the thumbnail. */
export const Cover: React.FC = () => {
  const frame = useCurrentFrame();
  const push = 1 + frame * 0.0009;
  const beat = 1 + 0.01 * Math.sin(frame / 4);
  const bob = (phase: number) => Math.sin(frame / 6 + phase) * 5;
  const cutout = 'drop-shadow(9px 0 0 #fff) drop-shadow(-9px 0 0 #fff) drop-shadow(0 -9px 0 #fff) drop-shadow(0 12px 14px rgba(5,8,40,0.5))';
  return (
    <AbsoluteFill style={{background: 'linear-gradient(180deg, #141c5c 0%, #2f3a9c 42%, #7d5cc4 70%, #f09ab0 100%)'}}>
      <AbsoluteFill>
        <svg viewBox="0 0 1080 1920">
          <defs>
            <radialGradient id="cover-glow">
              <stop offset="0.55" stopColor="#fff1b8" stopOpacity="0.75" />
              <stop offset="1" stopColor="#fff1b8" stopOpacity="0" />
            </radialGradient>
          </defs>
          {new Array(46).fill(0).map((_, i) => (
            <circle key={i} cx={random(`cx${i}`) * 1080} cy={random(`cy${i}`) * 1100} r={2 + random(`cr${i}`) * 4} fill="#fff" opacity={0.4 + 0.5 * Math.abs(Math.sin(frame / 14 + i))} />
          ))}
          <circle cx="540" cy="985" r="560" fill="url(#cover-glow)" />
          <circle cx="540" cy="985" r="385" fill="#fff3c4" />
          {[[330, 850, 46], [780, 1130, 58], [790, 800, 30], [250, 1050, 28]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#f3dc98" />)}
          <path d="M0,1330Q180,1230 400,1300T800,1280T1080,1250L1080,1920L0,1920Z" fill="#c9d6ff" />
          <House x={96} y={1240} scale={0.8} wall="#7a4fa8" />
          <House x={985} y={1210} scale={0.8} wall="#a5487a" />
          <path d="M0,1480Q260,1370 540,1450T1080,1420L1080,1920L0,1920Z" fill="#eaf0ff" />
        </svg>
      </AbsoluteFill>
      <Snow count={70} opacity={0.85} />
      <Camera zoom={push} origin="50% 60%">
        <AbsoluteFill style={{filter: cutout}}>
          <Actor who={Santa} x={540} y={985 + bob(0)} scale={1.42} mood="sly" sweat={3} look={{x: 0, y: 0.5}} left={{x: -225, y: 30}} right={{x: 225, y: 30}} />
        </AbsoluteFill>
        <AbsoluteFill style={{filter: cutout}}>
          <Actor who={Mom} x={226} y={1405 + bob(2)} scale={1.12} mood="shock" look={{x: 0.7, y: -0.7}} left={{x: -92, y: 232}} right={{x: 92, y: 232}} />
          <Actor who={Dad} x={858} y={1405 + bob(4)} scale={1.12} mood="shock" look={{x: -0.7, y: -0.7}} left={{x: -92, y: 232}} right={{x: 92, y: 232}} />
        </AbsoluteFill>
        <AbsoluteFill style={{filter: cutout}}>
          <Actor who={Son} x={540} y={1650 + bob(1)} scale={0.98} mood="happy" left={{x: -120, y: 330}} right={{x: 120, y: 330}} />
        </AbsoluteFill>
      </Camera>
      <AbsoluteFill>
        <svg viewBox="0 0 1080 1920">
          <path d="M-20,1850Q140,1770 300,1836T620,1846T880,1826T1100,1836L1100,1940L-20,1940Z" fill="#fff" stroke={INK} strokeWidth="8" />
          <Garland />
          {([[80, 690, 0.9, 0], [1000, 720, 1.1, 2], [150, 900, 0.5, 4], [955, 940, 0.55, 1]] as const).map(([x, y, size, phase]) => (
            <Star key={x} x={x} y={y} size={size} phase={phase} />
          ))}
        </svg>
      </AbsoluteFill>
      <AbsoluteFill style={{top: 138, alignItems: 'center'}}>
        <Ribbon text="ละครคุณธรรม ตอนพิเศษ" />
        <div style={{transform: `rotate(-3deg) scale(${beat})`, marginTop: 0}}>
          <DramaText text="ลูกไม่กลับบ้าน" size={158} />
          <DramaText text="คืนคริสต์มาส!?" size={138} color="#fff" style={{marginTop: -8}} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Scene0: React.FC<SceneProps> = () => (
  <AbsoluteFill>
    <Cover />
    <Sfx name="boom" at={0} volume={0.5} />
  </AbsoluteFill>
);

/* ------------------------------------------------------------ Scene 1 */

const Scene1: React.FC<SceneProps> = ({m, t}) => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, t.s1.duration], [1, 1.24], clamp);
  const lookAside = frame > t.s1.duration * 0.55 ? 1 : 0;
  return (
    <AbsoluteFill>
      <Camera zoom={zoom} origin="50% 58%">
        <LivingRoom />
        <Actor who={Mom} x={320} y={1030} scale={0.92} mood="worried" look={{x: lookAside, y: 0.3}} left={{x: -120, y: 370}} right={{x: 110, y: 370}} />
        <Actor who={Dad} x={735} y={1020} scale={0.92} mood="stern" look={{x: -lookAside, y: 0.2}} left={{x: -110, y: 370}} right={{x: 120, y: 370}} />
        <DinnerTable />
      </Camera>
      <AbsoluteFill style={{background: '#0b0a2a', opacity: 0.2}} />
      <Vignette strength={0.95} />
      <Letterbox size={interpolate(frame, [0, 24], [960, 130], clamp)} />
      <Subtitle line={m.s1} from={t.s1.voice} />
      <Voice line={m.s1} from={t.s1.voice} />
      <Sfx name="thunder" at={0} volume={0.55} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------ Scene 2 */

const Scene2: React.FC<SceneProps> = ({m, t, assets}) => {
  const frame = useCurrentFrame();
  const snap = useSnap(0);
  const dadSnap = useSnap(t.s2.dad);
  const shake = useShake([0, t.s2.dad], 22);
  const voice = {line: m.s2, from: t.s2.voice};
  const real = frame >= t.s2.realMom && frame < t.s2.dad;
  return (
    <AbsoluteFill>
      {frame < t.s2.realMom ? (
        <AbsoluteFill>
          <Camera zoom={interpolate(snap, [0, 1], [1, 1.42])} {...shake} origin="22% 52%">
            <LivingRoom tree={false} />
            <Actor who={Dad} x={800} y={1010} mood="stern" look={{x: -1, y: 0}} />
            <Actor who={Mom} x={360} y={1000} scale={1.05} mood="worried" voice={voice} sweat={4} look={{x: 0.7, y: 0}} left={{x: -170, y: 200}} right={{x: 150, y: 190}} />
            <DinnerTable y={1440} />
          </Camera>
          <SpeedLines color="rgba(255,255,255,0.75)" inner={650} count={52} />
          <Lightning at={3} x={150} />
          <Lightning at={9} x={930} flip />
        </AbsoluteFill>
      ) : real ? (
        <Sequence from={t.s2.realMom} layout="none">
          <FaceShot who="mom" assets={assets} background={['#5b1fa8', '#7d3fd0']} sweat={4} />
        </Sequence>
      ) : frame < t.s2.realDad ? (
        <Camera zoom={interpolate(dadSnap, [0, 1], [1, 1.35])} {...shake} origin="50% 50%">
          <LivingRoom tree={false} />
          <Actor who={Dad} x={540} y={960} scale={1.25} mood="stern" look={{x: -0.9, y: 0}} />
        </Camera>
      ) : (
        <Sequence from={t.s2.realDad} layout="none">
          <FaceShot who="dad" assets={assets} background={['#173a6b', '#24538f']} sweat={5} />
        </Sequence>
      )}
      <Vignette strength={0.7} />
      {frame >= t.s2.dad ? (
        <AbsoluteFill style={{top: 1410}}>
          <DramaText text={`(พ่อ${'.'.repeat(1 + (Math.floor((frame - t.s2.dad) / 13) % 3)).padEnd(3)})`} size={120} color="#fff" />
        </AbsoluteFill>
      ) : null}
      <Flash at={0} />
      <Flash at={t.s2.realMom} length={5} />
      <Subtitle line={m.s2} from={t.s2.voice} y={real ? 430 : 1500} />
      <Voice line={m.s2} from={t.s2.voice} />
      <Sfx name="boom" at={0} volume={0.6} />
      <Sfx name="thunder" at={3} volume={0.6} />
      <Sfx name="boom" at={t.s2.realMom} volume={0.42} />
      <Sfx name="whoosh" at={t.s2.dad - 5} volume={0.7} />
      <Sfx name="crickets" at={t.s2.dad + 5} volume={0.4} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------ Scene 3 */

const KnockWord: React.FC<{at: number; x: number; y: number; rotate: number}> = ({at, x, y, rotate}) => {
  const snap = useSnap(at, 340);
  if (useCurrentFrame() < at) return null;
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) rotate(${rotate}deg) scale(${interpolate(snap, [0, 1], [0.2, 1])})`}}>
      <DramaText text="ก๊อก!" size={190} color="#fff" />
    </div>
  );
};

const Scene3: React.FC<SceneProps> = ({m, t}) => {
  const frame = useCurrentFrame();
  const {knocks, reveal, voice} = t.s3;
  const shake = useShake(knocks, 42, 11);
  const push = useSnap(reveal);
  const door = useSnap(reveal, 150);
  const hop = knocks.reduce((sum, k) => sum + (frame >= k && frame < k + 9 ? Math.sin(((frame - k) / 9) * Math.PI) * 46 : 0), 0);
  const wave = Math.sin(frame / 3.2) * 40;
  return (
    <AbsoluteFill>
      {frame < reveal ? (
        <Camera {...shake} zoom={1.12}>
          <LivingRoom tree={false} />
          <Actor who={Mom} x={320} y={1060 - hop} mood="shock" look={{x: 0.9, y: 0}} left={{x: -168, y: 84}} right={{x: 168, y: 84}} />
          <Actor who={Dad} x={760} y={1050 - hop * 0.8} mood="shock" look={{x: 0.9, y: 0}} left={{x: -168, y: 84}} right={{x: 168, y: 84}} />
          <DinnerTable y={1470 + hop * 0.25} />
        </Camera>
      ) : (
        <Camera zoom={interpolate(push, [0, 1], [1.5, 1.05]) + (frame - reveal) * 0.0007} origin="50% 45%">
          <FrontDoor open={door} />
          <Actor
            who={Santa} x={540} y={790} scale={1.04} mood="happy" sweat={6}
            voice={{line: m.s3, from: voice}} left={{x: -250, y: 20 + wave * 0.5}} right={{x: 200, y: 330}} holdRight={<StickyNote />}
          />
        </Camera>
      )}
      <Vignette strength={frame < reveal ? 0.85 : 0.4} />
      {frame < reveal ? (
        <>
          <KnockWord at={knocks[0]} x={270} y={420} rotate={-14} />
          <KnockWord at={knocks[1]} x={800} y={600} rotate={11} />
          <KnockWord at={knocks[2]} x={500} y={250} rotate={-5} />
        </>
      ) : null}
      <Flash at={reveal} length={11} />
      <Subtitle line={m.s3} from={voice} y={1580} />
      <Voice line={m.s3} from={voice} />
      {knocks.map((k) => <Sfx key={k} name="knock" at={k} volume={0.85} />)}
      <Sfx name="sparkle" at={reveal} volume={0.7} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------ Scene 4 */

const Scene4: React.FC<SceneProps> = ({m, t}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {voice, panel, panelOut, duration} = t.s4;
  const zoom = interpolate(frame, [0, duration], [1.25, 1.75], clamp);
  const enter = spring({frame: frame - panel, fps, config: {damping: 13, stiffness: 170}});
  const leave = easeInOut(frame, panelOut - 5, panelOut + 4, 0, 1);
  const shown = enter * (1 - leave);
  const glance = Math.sin(frame / 13) > 0 ? 1 : -0.8;
  return (
    <AbsoluteFill>
      <Camera zoom={zoom} y={easeInOut(frame, panel, panel + 10, 0, 1) * (1 - leave) * 400} origin="50% 42%">
        <FrontDoor />
        <Actor
          who={Santa} x={540} y={800} mood="sly" sweat={5} look={{x: glance, y: 0}}
          voice={{line: m.s4, from: voice}} left={{x: -170, y: 190}} right={{x: 190, y: 350}} holdRight={<StickyNote />}
        />
      </Camera>
      <Spotlight strength={interpolate(frame, [0, 40], [0.3, 0.85], clamp)} y={42 + shown * 20} />
      {frame >= panel && shown > 0.01 ? (
        <div
          style={{
            position: 'absolute', left: 70, top: 190, width: 940, height: 760, overflow: 'hidden', borderRadius: 34,
            border: '14px solid #fff', boxShadow: '0 0 0 9px #2b1a1c, 0 30px 60px rgba(0,0,0,0.5)', boxSizing: 'border-box',
            transform: `translateY(${(1 - shown) * -900}px) rotate(${-2.5 + (1 - shown) * 14}deg)`,
          }}
        >
          <div style={{position: 'absolute', left: -8, top: -20, width: 930, height: 837}}>
            <Sequence from={panel} layout="none"><CodingDesk /></Sequence>
          </div>
        </div>
      ) : null}
      <Subtitle line={m.s4} from={voice} />
      <Voice line={m.s4} from={voice} />
      <Sfx name="whoosh" at={panel - 3} volume={0.7} />
      <Sfx name="pop" at={panel + 4} volume={0.7} />
      <Sfx name="whoosh" at={panelOut - 6} volume={0.6} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------ Scene 5 */

const NoGift: React.FC<{at: number}> = ({at}) => {
  const snap = useSnap(at, 220);
  const cross = useSnap(at + 12, 340);
  if (useCurrentFrame() < at) return null;
  return (
    <AbsoluteFill>
      <svg viewBox="0 0 1080 1920">
        <g transform={`translate(815 395) scale(${snap}) rotate(6)`} stroke="#2b1a1c" strokeWidth="9" strokeLinejoin="round">
          <circle r="190" fill="#fff" />
          <rect x="-96" y="-40" width="192" height="138" fill="#3aa0ff" />
          <rect x="-112" y="-78" width="224" height="52" fill="#58b4ff" />
          <rect x="-22" y="-78" width="44" height="176" fill="#ffd600" />
          <path d="M0,-78C-70,-150 -100,-90 0,-78C70,-150 100,-90 0,-78Z" fill="#ffd600" />
          <g transform={`scale(${cross})`} strokeLinecap="round" fill="none">
            <path d="M-120,-120L120,120M120,-120L-120,120" strokeWidth="58" />
            <path d="M-120,-120L120,120M120,-120L-120,120" stroke="#ff2d3f" strokeWidth="38" />
          </g>
        </g>
      </svg>
    </AbsoluteFill>
  );
};

const Punchline: React.FC<{line: Line; from: number}> = ({line, from}) => {
  const frame = useCurrentFrame();
  const pop = useSnap(0, 200);
  const second = useSnap(9, 240);
  const shake = useShake([0], 48, 20);
  const beat = 1 + 0.025 * Math.sin(frame / 3);
  return (
    <AbsoluteFill>
      <Sunburst a="#ff7a1a" b="#ffb21f" cy={1120} speed={1.4} />
      <Camera {...shake}>
        <Actor who={Santa} x={330} y={1130 - Math.abs(Math.sin(frame / 5)) * 40} scale={1.05} mood="happy" sweat={3} voice={{line, from}} left={{x: -240, y: 0}} right={{x: 230, y: 0}} />
        <Actor who={Son} x={800} y={1190 - Math.abs(Math.sin(frame / 5 + 1)) * 30} scale={0.95} mood="happy" left={{x: -110, y: 390}} right={{x: 110, y: 390}} holdRight={<g transform="translate(-110 10)"><ReportStack /></g>} />
        <Confetti at={2} />
        <AbsoluteFill style={{top: 250, alignItems: 'center'}}>
          <div style={{transform: `scale(${interpolate(pop, [0, 1], [3, 1]) * beat}) rotate(-4deg)`}}><DramaText text="ส่งรายงานสหกิจ" size={136} /></div>
          <div style={{transform: `scale(${interpolate(second, [0, 1], [0, 1]) * beat}) rotate(-4deg)`, marginTop: -10}}><DramaText text="ครบแล้ว!!!" size={208} color="#fff" /></div>
        </AbsoluteFill>
      </Camera>
    </AbsoluteFill>
  );
};

const Scene5: React.FC<SceneProps> = ({m, t, assets}) => {
  const frame = useCurrentFrame();
  const {a, b, hits, punch, c, parents} = t.s5;
  const lean = useSnap(b - 3, 120);
  const order: Person[] = ['mom', 'dad', 'son'];
  const colors: [string, string][] = [['#b3123a', '#d92a55'], ['#173a6b', '#24538f'], ['#0f6b57', '#199178']];
  const hit = hits.filter((h) => frame >= h).length - 1;
  const jump = Math.abs(Math.sin((frame - parents) / 4.5)) * 60;
  const speaking = frame < b - 3 ? {line: m.s5a, from: a} : {line: m.s5b, from: b};
  return (
    <AbsoluteFill>
      {frame < hits[0] ? (
        <>
          <Camera zoom={1.12 + lean * 0.75} origin="50% 40%">
            <FrontDoor />
            <Actor who={Santa} x={500} y={840} scale={1.05} mood={frame < b - 3 ? 'happy' : 'sly'} sweat={5} voice={speaking} left={{x: -230, y: 220 - lean * 60}} right={{x: 220, y: 200}} look={{x: 0, y: 0.2}} />
          </Camera>
          <Spotlight strength={0.25 + lean * 0.7} y={43} />
          {frame < b - 3 ? <NoGift at={a + sec(m.s5a.captions[1].start) + 4} /> : null}
        </>
      ) : frame < punch ? (
        <Sequence key={hit} from={hits[hit]} layout="none">
          <FaceShot who={order[hit]} assets={assets} background={colors[hit]} />
        </Sequence>
      ) : frame < parents ? (
        <Sequence from={punch} layout="none"><Punchline line={m.s5c} from={c - punch} /></Sequence>
      ) : (
        <AbsoluteFill>
          <Sunburst a="#ff5c8a" b="#ff86a8" speed={1.2} />
          <Actor who={Mom} x={310} y={840 - jump} scale={1.15} mood="happy" left={{x: -210, y: 40}} right={{x: 200, y: 40}} />
          <Actor who={Dad} x={780} y={840 - Math.abs(60 - jump)} scale={1.15} mood="happy" left={{x: -200, y: 40}} right={{x: 210, y: 40}} />
          <Confetti at={parents} />
        </AbsoluteFill>
      )}
      {hits.map((h) => <Flash key={h} at={h} length={4} peak={0.55} />)}
      <Flash at={punch} length={12} />
      <Flash at={parents} length={5} />
      <Subtitle line={m.s5a} from={a} />
      <Subtitle line={m.s5b} from={b} />
      <Subtitle line={m.s5c} from={c} skip={[0]} />
      <Voice line={m.s5a} from={a} />
      <Voice line={m.s5b} from={b} />
      <Voice line={m.s5c} from={c} />
      <Sfx name="pop" at={a + sec(m.s5a.captions[1].start) + 4} />
      <Sfx name="whoosh" at={b - 6} volume={0.6} />
      {hits.map((h, i) => <Sfx key={h} name="boom" at={h} volume={0.5 + i * 0.08} />)}
      <Sfx name="boom" at={punch} volume={0.6} />
      <Sfx name="sparkle" at={punch + 4} volume={0.6} />
      <Sfx name="sparkle" at={parents} volume={0.6} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------ Scene 6 */

const Polaroid: React.FC<{src?: string; at: number; x: number; y: number; rotate: number; size: number; children: React.ReactNode}> = ({src, at, x, y, rotate, size, children}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const drop = spring({frame: frame - at, fps, config: {damping: 12, stiffness: 110}});
  const swing = Math.sin((frame - at) / 14) * 5 * Math.exp(-Math.max(0, frame - at) / 50);
  return (
    <div
      style={{
        position: 'absolute', left: x, top: y - (1 - drop) * 1200, width: size, height: size * 1.15, padding: 20, boxSizing: 'border-box',
        background: '#fffdf6', borderRadius: 8, border: '6px solid #2b1a1c', boxShadow: '0 22px 40px rgba(60,20,0,0.35)',
        transform: `rotate(${rotate + swing}deg)`, transformOrigin: '50% 0%',
      }}
    >
      <div style={{width: size - 52, height: size - 52, overflow: 'hidden', background: '#bfe3f5'}}>
        {src ? <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} /> : (
          <svg viewBox="0 0 900 900" width="100%" height="100%">{children}</svg>
        )}
      </div>
    </div>
  );
};

const Scene6: React.FC<SceneProps> = ({m, t, assets}) => {
  const frame = useCurrentFrame();
  const {photo1, photo2, photo3, card, voice} = t.s6;
  const cardIn = useSnap(card, 150);
  const speak = {line: m.s6, from: voice};
  const family = (
    <>
      <g transform="translate(230 430) scale(0.8)"><Dad mood="happy" /></g>
      <g transform="translate(670 430) scale(0.8)"><Mom mood="happy" /></g>
      <g transform="translate(450 400) scale(0.86)"><Son mood="happy" /></g>
    </>
  );
  return (
    <AbsoluteFill>
      <LivingRoom light={easeInOut(frame, 0, 24, 0.55, 1)} tree={false} />
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 40%, rgba(255,244,200,0.6), transparent 65%)'}} />
      <Snow />
      <Polaroid src={assets.photo1} at={photo1} x={18} y={170} rotate={-8} size={370}>{family}</Polaroid>
      <Polaroid src={assets.photo3} at={photo3} x={692} y={170} rotate={8} size={370}>{family}</Polaroid>
      <Polaroid src={assets.photo2} at={photo2} x={290} y={52} rotate={-1.5} size={500}>{family}</Polaroid>
      <Actor who={Mom} x={225} y={1420} scale={0.92} mood="happy" left={{x: -170, y: 60 + Math.sin(frame / 5) * 24}} right={{x: 130, y: 330}} />
      <Actor who={Dad} x={855} y={1430} scale={0.92} mood="happy" left={{x: -130, y: 330}} right={{x: 170, y: 60 + Math.cos(frame / 5) * 24}} />
      <Actor who={Santa} x={540} y={1470} scale={0.9} mood="happy" left={{x: -190, y: 260}} right={{x: 190, y: 260}} />
      <Confetti at={card} count={90} />
      <AbsoluteFill>
        <div
          style={{
            position: 'absolute', left: 60, right: 60, top: 664, padding: '18px 20px 24px', background: '#fffaf0', borderRadius: 44,
            border: '10px solid #d3203a', boxShadow: '0 0 0 8px #fffaf0, 0 26px 50px rgba(80,20,0,0.35)', textAlign: 'center',
            transform: `scale(${cardIn}) rotate(${(1 - cardIn) * -10}deg)`,
          }}
        >
          <DramaText text={'สุขสันต์วันคริสต์มาส\nนะพ่อกับแม่'} size={88} color="#d3203a" stroke={0} style={{textShadow: 'none', lineHeight: 1.22}} />
          <DramaText text="รักนะจุ๊บๆ" size={104} color="#e0246f" stroke={0} style={{textShadow: 'none', lineHeight: 1.3}} />
          <DramaText text="(เดี๋ยวไปกินข้าวด้วย)" size={52} color="#5b3a2c" stroke={0} style={{textShadow: 'none'}} />
        </div>
      </AbsoluteFill>
      <Flash at={0} length={16} color="#fff6d8" />
      <AbsoluteFill style={{background: '#000', opacity: interpolate(frame, [t.s6.duration - 14, t.s6.duration - 1], [0, 1], clamp)}} />
      <Voice {...speak} />
      <Sfx name="whoosh" at={photo1} volume={0.5} />
      <Sfx name="whoosh" at={photo3} volume={0.5} />
      <Sfx name="whoosh" at={photo2} volume={0.5} />
      <Sfx name="sparkle" at={card} volume={0.6} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------- Music */

const FadedTrack: React.FC<{name: string; length: number; volume: number}> = ({name, length, volume}) => {
  const frame = useCurrentFrame();
  return (
    <Audio
      src={staticFile(`audio/${name}.wav`)}
      volume={interpolate(frame, [0, 10, length - 12, length], [0, volume, volume, 0], clamp)}
    />
  );
};

const Music: React.FC<{name: string; from: number; to: number; volume: number}> = ({name, from, to, volume}) => (
  <Sequence from={from} durationInFrames={to - from} layout="none">
    <FadedTrack name={name} length={to - from} volume={volume} />
  </Sequence>
);

export const ChristmasDrama: React.FC<DramaProps> = ({manifest, assets}) => {
  if (!manifest) return <AbsoluteFill style={{background: '#000'}} />;
  const t = buildTimeline(manifest);
  const scenes = [
    [Scene0, t.s0.duration], [Scene1, t.s1.duration], [Scene2, t.s2.duration], [Scene3, t.s3.duration],
    [Scene4, t.s4.duration], [Scene5, t.s5.duration], [Scene6, t.s6.duration],
  ] as const;
  const start = scenes.map((_, i) => scenes.slice(0, i).reduce((sum, [, d]) => sum + d, 0));
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Series>
        {scenes.map(([Scene, duration], i) => (
          <Series.Sequence key={i} durationInFrames={duration}>
            <Scene m={manifest} t={t} assets={assets} />
          </Series.Sequence>
        ))}
      </Series>
      <Music name="bgm_tension" from={start[1]} to={start[2] + t.s2.dad} volume={0.3} />
      <Music name="bgm_sneaky" from={start[3] + t.s3.reveal} to={start[5] + t.s5.b} volume={0.24} />
      <Music name="bgm_carol" from={start[6]} to={t.total} volume={0.45} />
    </AbsoluteFill>
  );
};
