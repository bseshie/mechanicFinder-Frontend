#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Get the project root directory
const projectRoot = path.resolve(__dirname, '..');

// Check if .env file already exists
const envPath = path.join(projectRoot, '.env');
const envExamplePath = path.join(projectRoot, '.env.example');

if (fs.existsSync(envPath)) {
    console.log('✅ .env file already exists');
    console.log('📁 Location:', envPath);
} else {
    // Create .env file
    const envContent = `# Google Maps API Configuration
GOOGLE_MAPS_API_KEY=AIzaSyCKM_cLs6dNLYnGn2aS5B599LGepkQlapM

# Backend API Configuration
BACKEND_BASE_URL=https://vehiclecare.deftpal.com

# App Configuration
APP_ENV=development
`;

    fs.writeFileSync(envPath, envContent);
    console.log('✅ Created .env file');
    console.log('📁 Location:', envPath);
}

// Create .env.example file
const envExampleContent = `# Google Maps API Configuration
GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here

# Backend API Configuration
BACKEND_BASE_URL=https://vehiclecare.deftpal.com

# App Configuration
APP_ENV=development
`;

if (fs.existsSync(envExamplePath)) {
    console.log('✅ .env.example file already exists');
} else {
    fs.writeFileSync(envExamplePath, envExampleContent);
    console.log('✅ Created .env.example file');
}

console.log('\n📋 Environment setup complete!');
console.log('\n🔧 Next steps:');
console.log('1. Edit the .env file with your actual API keys');
console.log('2. Restart your development server: npx expo start --clear');
console.log('3. The app will now use environment variables');
console.log('\n📚 See ENVIRONMENT_SETUP.md for more details');
