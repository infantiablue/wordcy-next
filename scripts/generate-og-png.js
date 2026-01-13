#!/usr/bin/env node

/**
 * Generate PNG version of OG image for better social media compatibility
 * Uses sharp library if available, otherwise creates HTML that can be screenshot
 */

const fs = require('fs');
const path = require('path');

const publicDir = path.join(__dirname, '..', 'public');
const svgPath = path.join(publicDir, 'og-image.svg');

// Check if sharp is available
let sharp;
try {
  sharp = require('sharp');
} catch (e) {
  console.log('⚠️  Sharp not available. Creating HTML preview instead.');
}

async function convertSvgToPng() {
  if (!sharp) {
    // Fallback: Create an HTML file that can be screenshot manually
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { margin: 0; padding: 0; }
    svg { display: block; }
  </style>
</head>
<body>
  ${fs.readFileSync(svgPath, 'utf-8')}
</body>
</html>
    `;

    fs.writeFileSync(path.join(publicDir, 'og-preview.html'), htmlContent);
    console.log('📝 Created og-preview.html');
    console.log('   Open this file in a browser and screenshot at 1200x630');
    console.log('   Or install sharp: npm install sharp --save-dev');
    return;
  }

  // Convert SVG to PNG using sharp
  try {
    const svgBuffer = fs.readFileSync(svgPath);

    await sharp(svgBuffer)
      .resize(1200, 630)
      .png({ quality: 90, compressionLevel: 9 })
      .toFile(path.join(publicDir, 'og-image.png'));

    await sharp(svgBuffer)
      .resize(1200, 630)
      .png({ quality: 90, compressionLevel: 9 })
      .toFile(path.join(publicDir, 'twitter-image.png'));

    console.log('✅ Created og-image.png (1200x630)');
    console.log('✅ Created twitter-image.png (1200x630)');

    // Get file sizes
    const pngSize = fs.statSync(path.join(publicDir, 'og-image.png')).size;
    console.log(`   File size: ${(pngSize / 1024).toFixed(1)}KB`);
  } catch (error) {
    console.error('❌ Error converting SVG to PNG:', error.message);
    console.log('   You can manually convert using: https://svgtopng.com');
  }
}

convertSvgToPng();
