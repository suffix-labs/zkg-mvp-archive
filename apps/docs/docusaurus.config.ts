import { themes as prismThemes } from "prism-react-renderer";
import type { Config } from "@docusaurus/types";
import type * as Preset from "@docusaurus/preset-classic";

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

const config: Config = {
  title: "ZKGenomics",
  tagline: "Privacy-Preserving Genomic Data Sharing with Zero-Knowledge Proofs",
  favicon: "img/favicon.ico",

  // Future flags, see https://docusaurus.io/docs/api/docusaurus-config#future
  future: {
    v4: true, // Improve compatibility with the upcoming Docusaurus v4
  },

  // Set the production url of your site here
  url: "https://docs.zkgenomics.xyz",
  baseUrl: "/",

  organizationName: "zkgenomics", // Usually your GitHub org/user name.
  projectName: "zkgenomics-docs",

  onBrokenLinks: "throw",
  onBrokenMarkdownLinks: "warn",

  // Even if you don't use internationalization, you can use this field to set
  // useful metadata like html lang. For example, if your site is Chinese, you
  // may want to replace "en" with "zh-Hans".
  i18n: {
    defaultLocale: "en",
    locales: ["en"],
  },

  // SEO and metadata
  customFields: {
    description:
      "Privacy-preserving genomic data sharing with zero-knowledge proofs. Secure, private, and developer-friendly genomics platform.",
    keywords: [
      "genomics",
      "privacy",
      "zero-knowledge",
      "blockchain",
      "genetics",
      "bioinformatics",
      "cryptography",
    ],
    metadata: [
      {
        name: "keywords",
        content:
          "genomics, privacy, zero-knowledge proofs, genetics, bioinformatics, cryptography, blockchain",
      },
      {
        name: "description",
        content:
          "Privacy-preserving genomic data sharing with zero-knowledge proofs. Secure, private, and developer-friendly genomics platform.",
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "ZKGenomics Documentation" },
    ],
  },

  presets: [
    [
      "classic",
      {
        docs: {
          sidebarPath: "./sidebars.ts",
          // Please change this to your repo.
        },
        blog: {
          showReadingTime: true,
          feedOptions: {
            type: ["rss", "atom"],
            xslt: true,
          },
          // Useful options to enforce blogging best practices
          onInlineTags: "warn",
          onInlineAuthors: "warn",
          onUntruncatedBlogPosts: "warn",
        },
        theme: {
          customCss: "./src/css/custom.css",
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    navbar: {
      title: "ZKGenomics",
      logo: {
        alt: "ZKGenomics Logo",
        src: "img/zkg-logo-no-text.png",
      },
      items: [
        {
          type: "docSidebar",
          sidebarId: "tutorialSidebar",
          position: "left",
          label: "Documentation",
        },
        // {
        //   to: "/blog",
        //   label: "Blog",
        //   position: "left",
        // },
        {
          href: "https://github.com/zkgenomics",
          label: "GitHub",
          position: "right",
        },
        {
          href: "https://zkgenomics.xyz",
          label: "Main Site",
          position: "right",
        },
      ],
    },
    footer: {
      style: "dark",
      links: [
        {
          title: "Documentation",
          items: [
            {
              label: "Getting Started",
              to: "/docs/intro",
            },
            {
              label: "Architecture",
              to: "/docs/architecture",
            },
            {
              label: "Examples",
              to: "/docs/examples",
            },
          ],
        },
        {
          title: "Community",
          items: [
            {
              label: "GitHub",
              href: "https://github.com/zkgenomics",
            },
            // {
            //   label: "Blog",
            //   to: "/blog",
            // },
          ],
        },
        {
          title: "More",
          items: [
            {
              label: "Main Website",
              href: "https://zkgenomics.xyz",
            },
            {
              label: "Privacy Policy",
              href: "https://zkgenomics.xyz/privacy",
            },
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} ZKGenomics, Inc. Built with Docusaurus.`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
