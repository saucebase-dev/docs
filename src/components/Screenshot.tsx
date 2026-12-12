import useBaseUrl from '@docusaurus/useBaseUrl';
import ThemedImage from '@theme/ThemedImage';

interface ScreenshotProps {
  /** Path under static/img/screenshots, without the `-light.webp` / `-dark.webp` ending. */
  src: string;
  alt: string;
}

/** A screenshot that follows the docs' light or dark theme. */
export function Screenshot({ src, alt }: ScreenshotProps): JSX.Element {
  const light = useBaseUrl(`/img/screenshots/${src}-light.webp`);
  const dark = useBaseUrl(`/img/screenshots/${src}-dark.webp`);

  return <ThemedImage alt={alt} sources={{ light, dark }} className="screenshot" />;
}
