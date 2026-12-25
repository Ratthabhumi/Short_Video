import {CalculateMetadataFunction, Composition, staticFile, Still} from 'remotion';
import {ChristmasDrama, Cover} from './ChristmasDrama';
import {Assets, buildTimeline, DramaProps, FPS, HEIGHT, Manifest, WIDTH} from './timeline';

/** Photos are optional. Without them every shot uses the drawn characters. */
const loadAssets = async (): Promise<Assets> => {
  const photos = await fetch(staticFile('assets/assets.json')).catch(() => null);
  return photos?.ok ? photos.json().catch(() => ({})) : {};
};

const calculateMetadata: CalculateMetadataFunction<DramaProps> = async () => {
  const voice = await fetch(staticFile('audio/manifest.json'));
  if (!voice.ok) {
    throw new Error('public/audio/manifest.json is missing. Run: python scripts/generate_audio.py');
  }
  const manifest = (await voice.json()) as Manifest;
  const assets = await loadAssets();
  return {durationInFrames: buildTimeline(manifest).total, props: {manifest, assets}};
};

const CoverStill: React.FC<DramaProps> = ({assets}) => <Cover assets={assets} />;

export const RemotionRoot: React.FC = () => (
  <>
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
  <Still
    id="Cover"
    component={CoverStill}
    width={WIDTH}
    height={HEIGHT}
    defaultProps={{manifest: null, assets: {}} as DramaProps}
    calculateMetadata={async () => ({props: {manifest: null, assets: await loadAssets()}})}
  />
  </>
);
