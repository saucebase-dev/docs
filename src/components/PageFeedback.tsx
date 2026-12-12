import { useState } from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import { useDoc } from '@docusaurus/plugin-content-docs/client';
import { renderIcon } from '@site/src/utils/iconMap';
import styles from './PageFeedback.module.css';

const ISSUES = 'https://github.com/saucebase-dev/docs/issues/new';

/** A GitHub issue link with the page filled in. */
export function issueUrl(title: string, pageUrl: string, question: string): string {
  const params = new URLSearchParams({ title, body: `Page: ${pageUrl}\n\n${question}\n` });
  return `${ISSUES}?${params}`;
}

/** "Was this helpful?" plus edit and report links. Votes go nowhere but GitHub: "No" opens an issue. */
export function PageFeedback(): JSX.Element {
  const { metadata } = useDoc();
  const { siteConfig } = useDocusaurusContext();
  const [voted, setVoted] = useState(false);
  const pageUrl = siteConfig.url + metadata.permalink;

  return (
    <div className={styles.feedback}>
      <p className={styles.heading}>Was this helpful?</p>
      {voted ? (
        <p className={styles.thanks}>Thanks for the feedback.</p>
      ) : (
        <div className={styles.buttons}>
          <button type="button" className={styles.button} onClick={() => setVoted(true)}>
            {renderIcon('lucide:thumbs-up', 18)} Yes
          </button>
          <a
            className={styles.button}
            href={issueUrl(`Docs feedback: ${metadata.title}`, pageUrl, 'What was missing or wrong?')}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setVoted(true)}
          >
            {renderIcon('lucide:thumbs-down', 18)} No
          </a>
        </div>
      )}
      {metadata.editUrl && (
        <a className={styles.link} href={metadata.editUrl} target="_blank" rel="noopener noreferrer">
          {renderIcon('lucide:pencil', 16)} Edit page
        </a>
      )}
      <a
        className={styles.link}
        href={issueUrl(`Docs: ${metadata.title}`, pageUrl, 'What is the problem?')}
        target="_blank"
        rel="noopener noreferrer"
      >
        {renderIcon('lucide:github', 16)} Report issue
      </a>
    </div>
  );
}
