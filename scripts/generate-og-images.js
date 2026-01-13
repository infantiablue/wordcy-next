#!/usr/bin/env node

/**
 * Generate placeholder OG and Twitter social preview images
 * Simple branded design with gradient background
 */

const fs = require('fs');
const path = require('path');

// Create SVG for OG image
const createSVG = () => `
<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <!-- Gradient background (amber to orange) -->
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#f59e0b;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#ea580c;stop-opacity:1" />
    </linearGradient>
  </defs>

  <!-- Background -->
  <rect width="1200" height="630" fill="url(#grad)"/>

  <!-- Decorative elements -->
  <circle cx="100" cy="100" r="80" fill="rgba(255,255,255,0.1)"/>
  <circle cx="1100" cy="530" r="120" fill="rgba(255,255,255,0.1)"/>

  <!-- Main content -->
  <text x="600" y="260" font-family="Inter, -apple-system, system-ui, sans-serif" font-size="80" font-weight="700" fill="white" text-anchor="middle">
    Wordcy
  </text>

  <text x="600" y="340" font-family="Inter, -apple-system, system-ui, sans-serif" font-size="36" font-weight="400" fill="rgba(255,255,255,0.95)" text-anchor="middle">
    Save Your Favorite Book Quotes
  </text>

  <!-- Book icon -->
  <g transform="translate(560, 400)">
    <rect x="0" y="0" width="80" height="60" rx="4" fill="rgba(255,255,255,0.9)"/>
    <rect x="10" y="10" width="60" height="40" fill="rgba(245,158,11,0.3)"/>
    <line x1="40" y1="10" x2="40" y2="50" stroke="rgba(245,158,11,0.5)" stroke-width="2"/>
  </g>
</svg>
`;

// Write SVG files
const publicDir = path.join(__dirname, '..', 'public');
const svgContent = createSVG();

// For now, write as SVG (browsers support SVG for OG images)
// User can convert to JPG later using online tools if needed
fs.writeFileSync(path.join(publicDir, 'og-image.svg'), svgContent);
fs.writeFileSync(path.join(publicDir, 'twitter-image.svg'), svgContent);

console.log('✅ Created OG and Twitter images as SVG');
console.log('📝 Note: These are placeholder SVGs. For production, convert to JPG using:');
console.log('   - https://svgtojpg.com (online converter)');
console.log('   - Or update layout.js to reference .svg files directly');
console.log('');
console.log('Created files:');
console.log('  - public/og-image.svg');
console.log('  - public/twitter-image.svg');
