# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## ZKGenomics Marketing Site

This is an Astro-based marketing website for ZKGenomics that showcases the platform and allows users to join the beta program.

## Development Commands

```bash
# Install dependencies (use pnpm as per monorepo setup)
pnpm install

# Start development server
pnpm dev

# Build for production
pnpm build

# Preview production build
pnpm preview

# Type checking
pnpm type-check
```

## Technology Stack

- **Framework**: Astro 5.5+ with React integration
- **Styling**: Tailwind CSS 4.1+ with custom theme variables
- **TypeScript**: Strict configuration extending Astro defaults
- **Icons**: astro-icon package with custom icon directory
- **Images**: Astro's built-in image optimization (noop service)

## Architecture Overview

### File Structure

```
src/
├── assets/          # Static assets (images, etc.)
├── components/      # Reusable Astro components
│   ├── Button.astro
│   ├── Footer.astro
│   └── Header.astro
├── layouts/         # Page layouts
│   └── Layout.astro # Base layout with meta tags and global styles
├── pages/           # File-based routing
│   ├── index.astro  # Homepage with hero section and partners
│   └── beta.astro   # Beta signup page
└── styles/
    └── global.css   # Global styles with Tailwind theme customization
```

### Key Features

- **Responsive Design**: Mobile-first approach with container max-width of 1200px
- **Partner Logos**: SVG imports displayed in partners section
- **Custom Branding**: Primary brand colors defined in CSS variables
- **Contact Integration**: Email contact button in header
- **Beta Program**: Dedicated beta signup page

### Styling Approach

- Uses Tailwind CSS 4.1+ with `@theme` directive for custom variables
- Global CSS includes responsive typography, mobile touch improvements, and container utilities
- Primary brand colors: `--color-primary-brand: #1b605e` and `--color-primary-background: #24464a`
- Blue color scheme throughout UI (blue-900, blue-800, blue-600)

### Component Patterns

- Astro components use frontmatter for imports and logic
- React components specifically scoped to `**/react/*` directory pattern
- Mobile-responsive navigation with JavaScript toggle functionality
- Image optimization using Astro's Image component with explicit dimensions

### Content Strategy

- Hero section focuses on genetic data privacy and control
- Three key value propositions highlighted with bullet points
- Partner showcase section with university logos (Yale, MIT) and organization SVGs (OpenCures, Starknet Foundation)
- Call-to-action button leading to beta signup

## Important Notes

- The site uses a noop image service, so images are served as-is without optimization
- Mobile menu functionality requires client-side JavaScript
- Partner SVGs are imported directly from public directory
- Contact information points to info@zkgenomics.xyz
