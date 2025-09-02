// Environment configuration
import Constants from 'expo-constants';

// Get environment variables from Expo Constants
const getEnvVar = (key: string, fallback?: string): string => {
    // First try to get from Expo Constants extra
    const expoValue = Constants.expoConfig?.extra?.[key];
    if (expoValue) {
        return expoValue;
    }

    // Then try process.env
    const envValue = process.env[key];
    if (envValue) {
        return envValue;
    }

    // Finally use fallback
    if (fallback) {
        return fallback;
    }

    console.warn(`Environment variable ${key} is not set`);
    return '';
};

// Environment configuration
export const ENV = {
    // Google Maps API
    GOOGLE_MAPS_API_KEY: getEnvVar('GOOGLE_MAPS_API_KEY', 'AIzaSyCKM_cLs6dNLYnGn2aS5B599LGepkQlapM'),

    // Backend API
    BACKEND_BASE_URL: getEnvVar('BACKEND_BASE_URL', 'https://vehiclecare.deftpal.com'),

    // App Environment
    APP_ENV: getEnvVar('APP_ENV', 'development'),

    // API Configuration
    SEARCH_RADIUS: 5000,
    SEARCH_DEBOUNCE_DELAY: 500,
    MECHANICS_LIMIT: 10,
    MAX_RETRY_ATTEMPTS: 5,
} as const;

// Platform-specific configuration
export const getGoogleMapsConfig = () => ({
    android: {
        apiKey: ENV.GOOGLE_MAPS_API_KEY,
    },
    ios: {
        apiKey: ENV.GOOGLE_MAPS_API_KEY,
    },
});

// Validate required environment variables
export const validateEnv = (): void => {
    const requiredVars = ['GOOGLE_MAPS_API_KEY', 'BACKEND_BASE_URL'];

    requiredVars.forEach(varName => {
        if (!ENV[varName as keyof typeof ENV]) {
            throw new Error(`Required environment variable ${varName} is not set`);
        }
    });

    console.log('Environment validation passed');
};

// Development helpers
export const isDevelopment = (): boolean => ENV.APP_ENV === 'development';
export const isProduction = (): boolean => ENV.APP_ENV === 'production';
