const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const inputPath = path.join(__dirname, '../public/logo.png');
const outputPath = path.join(__dirname, '../public/logo-optimized.png');
const backupPath = path.join(__dirname, '../public/logo-original.png');

async function optimizeLogo() {
  console.log('Optimizing logo.png for better compression while maintaining quality...\n');

  // Pre-flight check
  if (!fs.existsSync(inputPath)) {
    console.error(`✗ Error: Source file not found: ${inputPath}`);
    process.exit(1);
  }

  try {
    // Get original file stats
    const originalStats = fs.statSync(inputPath);
    console.log(`Original file: ${(originalStats.size / 1024).toFixed(2)}KB\n`);

    // Backup original
    console.log('Creating backup: logo-original.png');
    fs.copyFileSync(inputPath, backupPath);

    // Optimize with sharp - high quality PNG compression
    await sharp(inputPath)
      .png({
        quality: 95,           // High quality (0-100)
        compressionLevel: 9,   // Maximum compression (0-9)
        adaptiveFiltering: true,
        palette: true          // Use palette if possible for smaller file size
      })
      .toFile(outputPath);

    const optimizedStats = fs.statSync(outputPath);
    const savings = originalStats.size - optimizedStats.size;
    const savingsPercent = ((savings / originalStats.size) * 100).toFixed(1);

    console.log(`✓ Created optimized version: logo-optimized.png`);
    console.log(`  Size: ${(optimizedStats.size / 1024).toFixed(2)}KB`);
    console.log(`  Savings: ${(savings / 1024).toFixed(2)}KB (${savingsPercent}% reduction)\n`);

    if (savings > 0) {
      console.log('To apply optimization:');
      console.log('  1. Review logo-optimized.png to ensure quality is acceptable');
      console.log('  2. If satisfied, run: mv public/logo-optimized.png public/logo.png');
      console.log('  3. Original backup is saved as: public/logo-original.png');
    } else {
      console.log('✓ Original file is already well optimized! No changes needed.');
      fs.unlinkSync(outputPath);
      fs.unlinkSync(backupPath);
    }

  } catch (error) {
    console.error('✗ Failed to optimize logo:', error.message);
    process.exit(1);
  }
}

optimizeLogo().catch(error => {
  console.error('✗ Fatal error:', error.message);
  process.exit(1);
});
