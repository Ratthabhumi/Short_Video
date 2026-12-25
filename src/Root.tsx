import {CalculateMetadataFunction, Composition, staticFile} from 'remotion';
import {ChristmasDrama} from './ChristmasDrama';
import {Assets, buildTimeline, DramaProps, FPS, HEIGHT, Manifest, WIDTH} from './timeline';

const calculateMetadata: CalculateMetadataFunction<DramaProps> = async () => {
  const voice = await fetch(staticFile('audio/manifest.json'));
  if (!voice.ok) {
    throw new Error('public/audio/manifest.json is missing. Run: python scripts/generate_audio.py');
  }
  const manifest = (await voice.json()) as Manifest;
  // Photos are optional. Without them every shot uses the drawn characters.
  const photos = await fetch(staticFile('assets/assets.json')).catch(() => null);
  const assets: Assets = photos?.ok ? await photos.json().catch(() => ({})) : {};
  return {durationInFrames: buildTimeline(manifest).total, props: {manifest, assets}};
};

export const RemotionRoot: React.FC = () => (
  <Composition
    id="ChristmasDrama"
    component={ChristmasDrama}
    width={WIDTH}
    height={HEIGHT}
    fps={FPS}
    durationInFrames={FPS * 50}
    defaultProps={{manifest: null, assets: {}} as DramaProps}
    calculateMetadata={calculateMetadata}
  />
);
