import type { ReactNode } from "react";
import clsx from "clsx";
import Link from "@docusaurus/Link";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import Layout from "@theme/Layout";
import Heading from "@theme/Heading";

import styles from "./index.module.css";

function HomepageHeader() {
  const { siteConfig } = useDocusaurusContext();
  return (
    <header className={clsx("hero hero--primary", styles.heroBanner)}>
      <div className="container">
        <Heading as="h1" className="hero__title">
          {siteConfig.title}
        </Heading>
        <p className="hero__subtitle">{siteConfig.tagline}</p>
        <div className={styles.buttons}>
          {/* @ts-expect-error - Docusaurus Link component has React 19 type compatibility issues */}
          <Link
            className="button button--secondary button--lg"
            to="/docs/intro"
          >
            Get Started
          </Link>
          {/* @ts-expect-error - Docusaurus Link component has React 19 type compatibility issues */}
          <Link
            className="button button--outline button--secondary button--lg"
            to="/docs/architecture" 
            style={{ marginLeft: '1rem' }}
          >
            View Architecture
          </Link>
        </div>
      </div>
    </header>
  );
}

export default function Home(): JSX.Element {
  const { siteConfig } = useDocusaurusContext();
  return (
    <Layout
      title={`${siteConfig.title} Documentation`}
      description="Privacy-preserving genomic data sharing with zero-knowledge proofs. Secure, private, and developer-friendly genomics platform."
    >
      <HomepageHeader />
    </Layout>
  );
}
