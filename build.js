// Build script to copy compiled JS files to src directory
const fs = require('fs');
const path = require('path');

function copyFile(src, dest) {
  const destDir = path.dirname(dest);
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }
  fs.copyFileSync(src, dest);
}

function copyDir(src, dest) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  const files = fs.readdirSync(src);
  files.forEach(file => {
    const srcPath = path.join(src, file);
    const destPath = path.join(dest, file);
    const stat = fs.statSync(srcPath);
    if (stat.isDirectory()) {
      copyDir(srcPath, destPath);
    } else if (file.endsWith('.js')) {
      copyFile(srcPath, destPath);
    }
  });
}

// Copy compiled JS files from dist to src
const distDir = path.join(__dirname, 'dist');
const srcDir = path.join(__dirname, 'src');

if (fs.existsSync(distDir)) {
  copyDir(distDir, srcDir);
  console.log('Build completed: JS files copied to src directory');
} else {
  console.error('Error: dist directory not found. Please run "npm run build" first.');
  process.exit(1);
}

