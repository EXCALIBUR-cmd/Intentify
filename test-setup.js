#!/usr/bin/env node

/**
 * Validation script to test API integration before loading in Chrome
 * Run: node test-api.js
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🔍 Intentify Extension - Setup Validator\n');
console.log('═'.repeat(50));

let passed = 0;
let failed = 0;

// Test 1: Check if .env exists
console.log('\n✓ Test 1: Checking .env file...');
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  if (envContent.includes('VITE_OPENROUTER_API_KEY=')) {
    const apiKey = envContent.match(/VITE_OPENROUTER_API_KEY=(.+)/)?.[1]?.trim();
    if (apiKey && apiKey !== 'your_api_key_here' && apiKey.length > 10) {
      console.log('  ✅ PASS: .env file exists with valid-looking API key');
      console.log(`     Key preview: ${apiKey.substring(0, 10)}...${apiKey.substring(apiKey.length - 5)}`);
      passed++;
    } else {
      console.log('  ❌ FAIL: API key is missing or placeholder');
      console.log('     Fix: Add real OpenRouter API key to .env file');
      failed++;
    }
  } else {
    console.log('  ❌ FAIL: VITE_OPENROUTER_API_KEY not found in .env');
    failed++;
  }
} else {
  console.log('  ⚠️  WARNING: .env file not found');
  console.log('     Create: cp .env.example .env');
  console.log('     Then add your OpenRouter API key');
  failed++;
}

// Test 2: Check if .env is in .gitignore
console.log('\n✓ Test 2: Checking .gitignore...');
const gitignorePath = path.join(__dirname, '.gitignore');
if (fs.existsSync(gitignorePath)) {
  const gitignore = fs.readFileSync(gitignorePath, 'utf8');
  if (gitignore.includes('.env')) {
    console.log('  ✅ PASS: .env is properly ignored (won\'t leak API key)');
    passed++;
  } else {
    console.log('  ⚠️  WARNING: .env is not in .gitignore');
    console.log('     Important: Add .env to .gitignore to protect your API key');
    failed++;
  }
} else {
  console.log('  ❌ FAIL: .gitignore not found');
  failed++;
}

// Test 3: Check if required files exist
console.log('\n✓ Test 3: Checking project structure...');
const requiredFiles = [
  'src/services/ai.js',
  'src/utils/jsonExtractor.js',
  'src/components/ErrorMessage.jsx',
  'src/App.jsx',
  'public/manifest.json',
  'package.json'
];

let allFilesExist = true;
requiredFiles.forEach(file => {
  const filePath = path.join(__dirname, file);
  if (fs.existsSync(filePath)) {
    console.log(`  ✅ Found: ${file}`);
  } else {
    console.log(`  ❌ Missing: ${file}`);
    allFilesExist = false;
  }
});

if (allFilesExist) {
  passed++;
} else {
  failed++;
}

// Test 4: Check if dist folder exists
console.log('\n✓ Test 4: Checking build output...');
const distPath = path.join(__dirname, 'dist');
if (fs.existsSync(distPath)) {
  const manifestPath = path.join(distPath, 'manifest.json');
  if (fs.existsSync(manifestPath)) {
    console.log('  ✅ PASS: dist/manifest.json exists (ready for Chrome)');
    passed++;
  } else {
    console.log('  ❌ FAIL: dist/manifest.json not found');
    console.log('     Fix: Run "npm run build"');
    failed++;
  }
} else {
  console.log('  ⚠️  WARNING: dist folder not found');
  console.log('     Fix: Run "npm run build"');
  failed++;
}

// Test 5: Check node_modules
console.log('\n✓ Test 5: Checking dependencies...');
const nodeModulesPath = path.join(__dirname, 'node_modules');
if (fs.existsSync(nodeModulesPath)) {
  const requiredModules = ['react', 'react-dom', 'vite', 'tailwindcss'];
  let allModulesExist = true;
  
  requiredModules.forEach(mod => {
    const modPath = path.join(nodeModulesPath, mod);
    if (!fs.existsSync(modPath)) {
      console.log(`  ❌ Missing: ${mod}`);
      allModulesExist = false;
    }
  });
  
  if (allModulesExist) {
    console.log('  ✅ PASS: All required npm modules installed');
    passed++;
  } else {
    console.log('  ⚠️  Some modules missing. Run: npm install');
    failed++;
  }
} else {
  console.log('  ❌ FAIL: node_modules not found');
  console.log('     Fix: Run "npm install"');
  failed++;
}

// Summary
console.log('\n' + '═'.repeat(50));
console.log(`\n📊 Results: ${passed} passed, ${failed} failed\n`);

if (failed === 0) {
  console.log('✅ All checks passed! Your extension is ready.\n');
  console.log('Next steps:');
  console.log('1. Open Chrome: chrome://extensions/');
  console.log('2. Enable "Developer mode" (top-right)');
  console.log('3. Click "Load unpacked"');
  console.log('4. Select: ' + __dirname + '/dist');
  console.log('5. Click the extension icon to test\n');
  process.exit(0);
} else {
  console.log('⚠️  Please fix the above issues before loading in Chrome.\n');
  console.log('Common fixes:');
  console.log('• npm install         - Install dependencies');
  console.log('• npm run build       - Build the extension');
  console.log('• Create .env file    - Add your OpenRouter API key\n');
  process.exit(1);
}
