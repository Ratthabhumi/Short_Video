import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {KANIT} from '../fonts';
import {Line, sec} from '../timeline';

/** Thai vowels and tone marks above or below a letter take no width. */
const visibleLetters = (text: string) => text.replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, '').length;

export const DramaText: React.FC<{
  text: string;
  size: number;
  color?: string;
  stroke?: number;
  style?: React.CSSProperties;
}> = ({text, size, color = '#FFD600', stroke = size * 0.24, style}) => (
  <div
    style={{
      fontFamily: KANIT,
      fontWeight: 900,
      fontSize: size,
      lineHeight: 1.3,
      color,
      textAlign: 'center',
      whiteSpace: 'pre',
      WebkitTextStroke: `${stroke}px #0b0705`,
      paintOrder: 'stroke fill',
      strokeLinejoin: 'round',
      textShadow: `0 ${size * 0.09}px ${size * 0.05}px rgba(0,0,0,0.55)`,
      ...style,
    }}
  >
    {text}
  </div>
);

/** Drama captions for one voice line. `from` is the frame where the voice starts. */
export const Subtitle: React.FC<{line: Line; from: number; skip?: number[]; y?: number}> = ({
  line,
  from,
  skip = [],
  y = 1500,
}) => {
  const frame = useCurrentFrame() - from;
  const {fps} = useVideoConfig();
  const index = line.captions.findIndex((c) => frame >= sec(c.start) - 1 && frame < sec(c.end) - 1);
  if (index < 0 || skip.includes(index)) return null;
  const caption = line.captions[index];
  const age = frame - sec(caption.start) + 1;
  const pop = spring({frame: age, fps, config: {damping: 12, stiffness: 260, mass: 0.6}});
  const size = Math.min(112, 960 / (visibleLetters(caption.text) * 0.56));
  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          top: y,
          width: '100%',
          display: 'flex',
          justifyContent: 'center',
          transform: `translateY(-50%) scale(${interpolate(pop, [0, 1], [0.72, 1])}) rotate(${interpolate(pop, [0, 1], [-2.5, 0])}deg)`,
        }}
      >
        <DramaText text={caption.text} size={size} />
      </div>
    </AbsoluteFill>
  );
};
