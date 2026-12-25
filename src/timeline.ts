export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

export type Caption = {text: string; start: number; end: number};
export type Line = {
  file: string;
  duration: number;
  speechEnd: number;
  captions: Caption[];
  /** One [open, wide] pair per frame. */
  mouth: [number, number][];
};
export type LineId = 's1' | 's2' | 's3' | 's4' | 's5a' | 's5b' | 's5c' | 's6';
export type Manifest = Record<LineId, Line>;
export type Assets = Partial<Record<'mom' | 'dad' | 'son' | 'photo1' | 'photo2' | 'photo3', string>>;

export type DramaProps = {manifest: Manifest | null; assets: Assets};

export const sec = (seconds: number) => Math.round(seconds * FPS);

/** Every cue below is a frame number counted from the start of its own scene. */
export const buildTimeline = (m: Manifest) => {
  const voiceEnd = (start: number, id: LineId) => start + sec(m[id].speechEnd);

  // The cover opens the video, so its first frame is also the thumbnail.
  const s0 = {duration: sec(1.7)};

  const s1 = {voice: sec(0.8), duration: 0};
  s1.duration = voiceEnd(s1.voice, 's1') + sec(0.5);

  const s2 = {voice: sec(0.35), realMom: 0, dad: 0, realDad: 0, duration: 0};
  s2.realMom = s2.voice + sec(m.s2.captions[3].start) - 2;
  s2.dad = voiceEnd(s2.voice, 's2') + sec(0.25);
  s2.realDad = s2.dad + sec(0.75);
  s2.duration = s2.realDad + sec(1.5);

  const knocks = [sec(0.35), sec(0.75), sec(1.15)];
  const s3 = {knocks, reveal: sec(2.1), voice: sec(2.75), duration: 0};
  s3.duration = voiceEnd(s3.voice, 's3') + sec(0.45);

  const s4 = {voice: sec(0.3), panel: 0, panelOut: 0, duration: 0};
  s4.panel = s4.voice + sec(m.s4.captions[2].start) - 4;
  s4.panelOut = s4.voice + sec(m.s4.captions[4].start) - 2;
  s4.duration = voiceEnd(s4.voice, 's4') + sec(0.45);

  const s5 = {a: sec(0.2), b: 0, hits: [0, 0, 0], punch: 0, c: 0, parents: 0, duration: 0};
  s5.b = voiceEnd(s5.a, 's5a') + sec(0.3);
  const firstHit = voiceEnd(s5.b, 's5b') + sec(0.35);
  s5.hits = [firstHit, firstHit + sec(0.6), firstHit + sec(1.2)];
  s5.punch = firstHit + sec(1.95);
  s5.c = s5.punch + sec(0.4);
  s5.parents = s5.c + sec(m.s5c.captions[1].start) - 2;
  s5.duration = voiceEnd(s5.c, 's5c') + sec(0.6);

  const s6 = {photo1: sec(0.4), photo2: sec(1.1), photo3: sec(0.75), card: sec(1.7), voice: sec(1.7), duration: 0};
  s6.duration = Math.max(sec(8.4), voiceEnd(s6.voice, 's6') + sec(3));

  const total = [s0, s1, s2, s3, s4, s5, s6].reduce((sum, s) => sum + s.duration, 0);
  return {s0, s1, s2, s3, s4, s5, s6, total};
};

export type Timeline = ReturnType<typeof buildTimeline>;
