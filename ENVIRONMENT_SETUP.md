# Environment Variables Setup

This guide explains how to set up environment variables for the VehicleCare app.

## 📁 Environment Files

### 1. Create `.env` file
Create a `.env` file in the root directory of your project:

```bash
# Google Maps API Configuration
GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here

# Backend API Configuration
BACKEND_BASE_URL=https://vehiclecare.deftpal.com

# App Configuration
APP_ENV=development
```

### 2. Create `.env.example` file
Create a `.env.example` file as a template (this can be committed to git):

```bash
# Google Maps API Configuration
GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here

# Backend API Configuration
BACKEND_BASE_URL=https://vehiclecare.deftpal.com

# App Configuration
APP_ENV=development
```

## 🔧 Configuration Files

### app.config.js
The `app.config.js` file dynamically loads environment variables:

```javascript
import { ExpoConfig, ConfigContext } from 'expo/config';

const getEnvVar = (key, fallback = '') => {
  return process.env[key] || fallback;
};

export default ({ config }: ConfigContext): ExpoConfig => ({
  // ... other config
  android: {
    config: {
      googleMaps: {
        apiKey: getEnvVar('GOOGLE_MAPS_API_KEY', 'fallback_key'),
      },
    },
  },
  ios: {
    config: {
      googleMapsApiKey: getEnvVar('GOOGLE_MAPS_API_KEY', 'fallback_key'),
    },
  },
  extra: {
    googleMapsApiKey: getEnvVar('GOOGLE_MAPS_API_KEY', 'fallback_key'),
    backendBaseUrl: getEnvVar('BACKEND_BASE_URL', 'https://vehiclecare.deftpal.com'),
    appEnv: getEnvVar('APP_ENV', 'development'),
  },
});
```

### config/env.ts
Environment variables are loaded through `config/env.ts`:

```typescript
import Constants from 'expo-constants';

const getEnvVar = (key: string, fallback?: string): string => {
  const value = Constants.expoConfig?.extra?.[key] || process.env[key];
  return value || fallback || '';
};

export const ENV = {
  GOOGLE_MAPS_API_KEY: getEnvVar('GOOGLE_MAPS_API_KEY', 'fallback_key'),
  BACKEND_BASE_URL: getEnvVar('BACKEND_BASE_URL', 'https://vehiclecare.deftpal.com'),
  APP_ENV: getEnvVar('APP_ENV', 'development'),
} as const;
```

## 🚀 Usage

### In Components/Services
Import and use environment variables:

```typescript
import { ENV } from '../config/env';

// Use environment variables
const apiKey = ENV.GOOGLE_MAPS_API_KEY;
const baseUrl = ENV.BACKEND_BASE_URL;
```

### Validation
Validate environment variables on app startup:

```typescript
import { validateEnv } from '../config/env';

// In your app entry point
validateEnv();
```

## 🔒 Security

### .gitignore
The `.env` file is already in `.gitignore` to prevent committing sensitive data:

```gitignore
# Environment variables
.env
```

### Best Practices
1. **Never commit `.env` files** to version control
2. **Use `.env.example`** as a template
3. **Validate environment variables** on app startup
4. **Use fallback values** for development
5. **Rotate API keys** regularly

## 📱 Platform-Specific Configuration

### Android
Google Maps API key is configured in `app.config.js`:

```javascript
android: {
  config: {
    googleMaps: {
      apiKey: getEnvVar('GOOGLE_MAPS_API_KEY', 'fallback_key'),
    },
  },
},
```

### iOS
Google Maps API key is configured in `app.config.js`:

```javascript
ios: {
  config: {
    googleMapsApiKey: getEnvVar('GOOGLE_MAPS_API_KEY', 'fallback_key'),
  },
},
```

## 🔄 Environment Switching

### Development
```bash
APP_ENV=development
```

### Production
```bash
APP_ENV=production
```

### Staging
```bash
APP_ENV=staging
```

## 📋 Required Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `GOOGLE_MAPS_API_KEY` | Google Maps API key | ✅ | Fallback key |
| `BACKEND_BASE_URL` | Backend API base URL | ✅ | https://vehiclecare.deftpal.com |
| `APP_ENV` | Application environment | ❌ | development |

## 🛠️ Troubleshooting

### Common Issues

1. **API Key Not Working**
   - Ensure the API key has the required APIs enabled
   - Check if the key is properly formatted
   - Verify billing is set up for Google Cloud

2. **Environment Variables Not Loading**
   - Restart the development server
   - Check if the `.env` file is in the root directory
   - Verify the variable names match exactly

3. **Build Issues**
   - Clear cache: `npx expo start --clear`
   - Rebuild: `npx expo build:clean`

## 📚 Additional Resources

- [Expo Environment Variables](https://docs.expo.dev/guides/environment-variables/)
- [Google Maps Platform](https://developers.google.com/maps/documentation)
- [React Native Environment Variables](https://reactnative.dev/docs/environment-variables)
