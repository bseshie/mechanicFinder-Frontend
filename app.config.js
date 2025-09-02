// Load environment variables
const getEnvVar = (key, fallback = '') => {
    return process.env[key] || fallback;
};

export default ({ config }) => ({
    ...config,
    android: {
        ...config.android,
        config: {
            ...config.android?.config,
            googleMaps: {
                apiKey: getEnvVar('GOOGLE_MAPS_API_KEY', 'AIzaSyCKM_cLs6dNLYnGn2aS5B599LGepkQlapM'),
            },
        },
    },
    extra: {
        ...config.extra,
        googleMapsApiKey: getEnvVar('GOOGLE_MAPS_API_KEY', 'AIzaSyCKM_cLs6dNLYnGn2aS5B599LGepkQlapM'),
        backendBaseUrl: getEnvVar('BACKEND_BASE_URL', 'https://vehiclecare.deftpal.com'),
        appEnv: getEnvVar('APP_ENV', 'development'),
    },
});
