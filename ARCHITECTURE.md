# VehicleCare Architecture

This document outlines the comprehensive architecture of VehicleCare, featuring backend-focused services, enhanced battery prediction systems, and essential device services.

## Directory Structure

```
VehicleCare/
├── types/           # Backend TypeScript interfaces and device types
├── services/        # Backend API services and device services
├── hooks/           # Custom React hooks for backend and device state management
├── utils/           # Utility functions and helpers
├── constants/       # API configuration and constants
├── components/      # Reusable UI components
├── screens/         # Screen components (UI only)
├── styles/          # Styling utilities
└── assets/          # Images, fonts, and static resources
```

## Architecture Principles

### 1. **Backend Services Integration**
All backend services integrate directly with backend API endpoints for optimal performance:

- `backendAuthService`: User authentication with JWT tokens
- `chatService`: AI chat functionality with backend integration
- `mechanicService`: Mechanic finder using backend API with Google Maps fallback
- `batteryService`: Enhanced battery prediction and monitoring

### 2. **Enhanced Battery Prediction System**
Advanced battery health and charging time prediction with multiple layers:

- **Basic Prediction**: Simple battery health assessment
- **Enhanced Prediction**: Comprehensive charging time calculation with detailed parameters
- **Real-time Monitoring**: Continuous battery status tracking
- **Smart Caching**: 24-hour cache validity for predictions

### 3. **Device Services**
Essential device functionality services for local operations:

- `locationService`: User's current location from device GPS
- `batteryService`: Device battery monitoring (when available)

### 4. **Custom Hooks Architecture**
Hooks manage state and coordinate between services and UI:

- `useAuth`: Authentication state management with backend
- `useChat`: Chat state and message handling
- `useLocation`: User's current location state management
- `useMechanics`: Mechanic shop data management with distance sorting
- `useBattery`: Enhanced battery monitoring and prediction management

### 5. **Type Safety & Data Flow**
All data structures use comprehensive TypeScript interfaces:

**Backend Types:**
- `BackendAuthUser`: User authentication data
- `BackendLoginRequest`/`BackendRegisterRequest`: Authentication requests
- `LoginResponse`/`RegisterResponse`: Authentication responses
- `Message`: Chat message structure
- `Mechanic`: Mechanic shop information with distance calculations

**Battery Types:**
- `BatteryPredictionRequest`: Basic battery prediction parameters
- `BatteryPredictionResponse`: Basic prediction results
- `EnhancedChargingTimeRequest`: Comprehensive charging parameters
- `EnhancedChargingTimeResponse`: Detailed charging time predictions
- `BatteryData`: Integrated battery monitoring data

**Device Types:**
- `Location`: User's GPS coordinates and map region

## Enhanced Battery Prediction Architecture

### **Multi-Layer Prediction System**

```
┌─────────────────────────────────────────────────────────────┐
│                    User Interface Layer                     │
├─────────────────────────────────────────────────────────────┤
│                 Battery Monitoring Screen                   │
│              Enhanced Prediction Form Modal                 │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                     Hook Management Layer                   │
├─────────────────────────────────────────────────────────────┤
│                    useBattery Hook                         │
│              predictEnhancedChargingTime()                 │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    Service Layer                           │
├─────────────────────────────────────────────────────────────┤
│                  batteryService                            │
│              predictEnhancedChargingTime()                 │
│              cacheEnhancedChargingTimePrediction()         │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                     API Layer                              │
├─────────────────────────────────────────────────────────────┤
│              POST /api/predict/                            │
│              Unified Battery Prediction                    │
│              (Basic + Enhanced Modes)                     │
└─────────────────────────────────────────────────────────────┘
```

### **Prediction Data Flow**

1. **Form Input**: User provides detailed battery parameters
2. **API Request**: Enhanced prediction endpoint with comprehensive data
3. **ML Processing**: Backend processes parameters using trained models
4. **Response**: Detailed charging time estimates and efficiency metrics
5. **Caching**: Results stored locally for 24 hours
6. **Display**: Rich visualization in monitoring screen

## Backend API Endpoints

### **Authentication**
- `POST /api/users/register/` - User registration
- `POST /api/users/login/` - User login

### **Services**
- `GET /api/mechanicFinder/nearby-mechanics/` - Find nearby mechanics with distance sorting
- `POST /api/chatbot/chat/` - Chat with AI assistant

### **Battery Optimization**
- `POST /api/predict/` - Unified battery prediction endpoint (supports both basic and enhanced modes)

## Mechanic Finder Architecture

### **Distance-Based Sorting Algorithm**
- **Algorithm**: JavaScript's built-in `Array.sort()` with Timsort implementation
- **Complexity**: O(n log n) time, O(n) space
- **Sorting Criteria**: Distance from user location (closest first)
- **Distance Calculation**: Haversine formula for Earth's surface
- **Fallback Handling**: Works with or without backend-provided distances

### **Multi-Source Data Integration**
- **Google Maps API**: Primary source for mechanic discovery
- **Local Database**: Fallback for offline scenarios
- **Real-time Updates**: Dynamic distance recalculation based on user location

## Usage Examples

### **Enhanced Battery Prediction**
```typescript
import { useBattery } from '@/hooks';

const { predictEnhancedChargingTime } = useBattery();

const result = await predictEnhancedChargingTime({
  "EV Model": "Model B",
  "Charging Duration (min)": 100,
  "Charging Mode": "Fast",
  "Battery Type": "Li-ion",
  "SOC (%)": 14.0,
  "Battery Temp (°C)": 28.0,
  "Ambient Temp (°C)": 22.0,
  "Degradation Rate (%)": 8.0,
  "Efficiency (%)": 98.5,
  "Voltage (V)": 400.0,
  "Current (A)": 50.0,
  "Charging Cycles": 250
});
```

### **Using Backend Services**
```typescript
import { backendAuthService } from '@/services';

const response = await backendAuthService.login(username, password);
```

### **Using Device Services**
```typescript
import { locationService } from '@/services';

const location = await locationService.getCurrentLocation();
```

### **Using Custom Hooks**
```typescript
import { useAuth, useLocation, useBattery } from '@/hooks';

const { signIn, signUp, user, isAuthenticated } = useAuth();
const { location, getCurrentLocation } = useLocation();
const { batteryData, predictEnhancedChargingTime } = useBattery();
```

## Data Caching Strategy

### **Prediction Cache Management**
- **Basic Predictions**: 24-hour validity
- **Enhanced Predictions**: 24-hour validity with comprehensive parameters
- **Cache Keys**: Separate storage for different prediction types
- **Auto-Refresh**: Automatic cache invalidation and refresh

### **Location Cache Strategy**
- **GPS Data**: Real-time updates with fallback to cached location
- **Mechanic Data**: Distance-based sorting with real-time recalculation

## Benefits

1. **Hybrid Architecture**: Backend services for data, device services for local functionality
2. **Enhanced Battery Intelligence**: Multi-layer prediction system for accurate charging estimates
3. **Direct API Integration**: No unnecessary wrapper layers for backend calls
4. **Device Integration**: Direct access to device GPS without backend dependency
5. **Type Safety**: Full TypeScript support with comprehensive interfaces
6. **Maintainability**: Clear separation between backend and device concerns
7. **Scalability**: Easy to add new backend endpoints or device services
8. **Performance**: Optimized distance sorting and smart caching strategies
9. **User Experience**: Rich visualizations and real-time data updates
10. **Offline Capability**: Local caching for offline functionality

## Future Enhancements

- **Real-time Battery Monitoring**: Live battery status updates
- **Predictive Maintenance**: AI-powered maintenance scheduling
- **Enhanced Maps**: Advanced mechanic discovery with filtering
- **Battery Health Trends**: Historical data analysis and trends
- **Integration APIs**: Third-party service provider integrations 