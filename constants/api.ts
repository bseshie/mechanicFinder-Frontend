// API Configuration
import { ENV } from '../config/env';

export const API_CONFIG = {
    SEARCH_RADIUS: ENV.SEARCH_RADIUS, // meters
    SEARCH_DEBOUNCE_DELAY: ENV.SEARCH_DEBOUNCE_DELAY, // milliseconds
    BACKEND_BASE_URL: ENV.BACKEND_BASE_URL,
    MECHANICS_LIMIT: ENV.MECHANICS_LIMIT, // Number of mechanics to fetch per request
    MAX_RETRY_ATTEMPTS: ENV.MAX_RETRY_ATTEMPTS, // Maximum retry attempts for API calls
} as const;

// Google Maps API Configuration
export const GOOGLE_MAPS_CONFIG = {
    API_KEY: ENV.GOOGLE_MAPS_API_KEY,
    DIRECTIONS_API_BASE_URL: "https://maps.googleapis.com/maps/api/directions/json",
} as const;

// API Endpoints
export const ENDPOINTS = {
    // Backend authentication endpoints
    USER_REGISTER: '/api/users/register/',
    USER_LOGIN: '/api/users/login/',
    MECHANIC_FINDER: '/api/mechanicFinder/nearby-mechanics/',
    CHAT: '/api/chatbot/chat/',
    BATTERY_PREDICT: '/api/predict/',
} as const;

// HTTP Status Codes
export const HTTP_STATUS = {
    OK: 200,
    CREATED: 201,
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    NOT_FOUND: 404,
    INTERNAL_SERVER_ERROR: 500,
} as const;
