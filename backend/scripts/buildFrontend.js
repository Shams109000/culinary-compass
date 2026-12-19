const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const backendDir = path.resolve(__dirname, '..');
const frontendDir = path.resolve(backendDir, '..', 'frontend');
const frontendDistDir = path.join(frontendDir, 'dist');
const backendDistDir = path.join(backendDir, 'dist');

function run(command, cwd, nodeEnv = 'production') {
  console.log(`[buildFrontend] Running "${command}" in ${cwd}`);
  execSync(command, {
    cwd,
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_ENV: nodeEnv,
    },
  });
}

if (!fs.existsSync(path.join(frontendDir, 'package.json'))) {
  if (fs.existsSync(path.join(backendDistDir, 'index.html'))) {
    console.log('[buildFrontend] Frontend source directory not present; using prebuilt backend/dist.');
    process.exit(0);
  }
  console.error(
    `[buildFrontend] Cannot locate frontend workspace at ${frontendDir}. Enable "Include files outside the Root Directory" in Vercel.`
  );
  process.exit(1);
}

const hasFrontendNodeModules = fs.existsSync(path.join(frontendDir, 'node_modules'));
if (process.env.VERCEL || !hasFrontendNodeModules) {
  const installCmd = fs.existsSync(path.join(frontendDir, 'package-lock.json'))
    ? 'npm ci --include=dev'
    : 'npm install --include=dev';
  // Ensure Vite, Tailwind, and dev build tools install even when NODE_ENV=production on Vercel
  run(installCmd, frontendDir, 'development');
}
run('npm run build', frontendDir, 'production');

if (!fs.existsSync(path.join(frontendDistDir, 'index.html'))) {
  console.error(`[buildFrontend] Frontend build failed: missing ${path.join(frontendDistDir, 'index.html')}`);
  process.exit(1);
}

fs.rmSync(backendDistDir, { recursive: true, force: true });
fs.cpSync(frontendDistDir, backendDistDir, { recursive: true });
console.log(`[buildFrontend] Copied React build output to ${backendDistDir}`);
