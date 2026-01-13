const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const sizes = [
  { name: 'favicon-16x16.png', size: 16 },
  { name: 'favicon-32x32.png', size: 32 },
  { name: 'apple-touch-icon.png', size: 180 },
  { name: 'android-chrome-192x192.png', size: 192 },
  { name: 'android-chrome-512x512.png', size: 512 },
];

const inputPath = path.join(__dirname, '../public/logo.png');
const outputDir = path.join(__dirname, '../public/icons');

async function generateIcons() {
  console.log('Generating icon variants from logo.png...\n');

  // Pre-flight checks
  if (!fs.existsSync(inputPath)) {
    console.error(`✗ Error: Source file not found: ${inputPath}`);
    console.error('Please ensure logo.png exists in the public directory.');
    process.exit(1);
  }

  if (!fs.existsSync(outputDir)) {
    console.error(`✗ Error: Output directory not found: ${outputDir}`);
    console.log(`Creating output directory: ${outputDir}`);
    try {
      fs.mkdirSync(outputDir, { recursive: true });
      console.log(`✓ Created output directory\n`);
    } catch (error) {
      console.error(`✗ Failed to create output directory:`, error.message);
      process.exit(1);
    }
  }

  const failures = [];

  for (const { name, size } of sizes) {
    const outputPath = path.join(outputDir, name);

    try {
      await sharp(inputPath)
        .resize(size, size, {
          fit: 'contain',
          background: { r: 255, g: 255, b: 255, alpha: 0 }
        })
        .png()
        .toFile(outputPath);

      const stats = fs.statSync(outputPath);
      console.log(`✓ Generated ${name} (${size}x${size}px) - ${(stats.size / 1024).toFixed(2)}KB`);
    } catch (error) {
      console.error(`✗ Failed to generate ${name}:`, error.message);
      failures.push({ name, error: error.message });
    }
  }

  if (failures.length > 0) {
    console.error(`\n✗ ${failures.length} icon(s) failed to generate:`);
    failures.forEach(f => console.error(`  - ${f.name}: ${f.error}`));
    process.exit(1);
  }

  console.log('\n✓ All icons generated successfully!');
}

generateIcons().catch(error => {
  console.error('✗ Fatal error:', error.message);
  process.exit(1);
});
