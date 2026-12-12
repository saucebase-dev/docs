import Desktop from '@theme-original/DocItem/TOC/Desktop';
import type DesktopType from '@theme/DocItem/TOC/Desktop';
import type { WrapperProps } from '@docusaurus/types';
import { PageFeedback } from '@site/src/components/PageFeedback';

type Props = WrapperProps<typeof DesktopType>;

// Docusaurus loads theme overrides by their default export.
export default function DesktopWrapper(props: Props): JSX.Element {
  return (
    <>
      <Desktop {...props} />
      <PageFeedback />
    </>
  );
}
