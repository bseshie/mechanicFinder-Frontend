# VehicleCare App 🚗⚡

A React Native mobile application for intelligent vehicle maintenance and advanced battery monitoring, built with Expo and TypeScript. Features AI-powered battery prediction and comprehensive mechanic discovery.

## ✨ Key Features

### 🔋 **Advanced Battery Intelligence**
- **Basic Battery Health Prediction**: ML-powered battery health assessment
- **Enhanced Charging Time Prediction**: Comprehensive charging time calculation with detailed parameters
- **Real-time Battery Monitoring**: Continuous battery status tracking and visualization
- **Smart Caching**: 24-hour cache validity for predictions with offline support

### 📍 **Intelligent Location Services**
- **Nearby Mechanic Discovery**: Find mechanics with distance-based sorting
- **Google Maps Integration**: Primary source with local database fallback
- **Real-time Distance Calculation**: Haversine formula for accurate Earth surface distances
- **Offline Capability**: Cached mechanic data for offline scenarios

### 💬 **AI-Powered Chat Assistant**
- **Vehicle Care Support**: Get expert advice on vehicle maintenance
- **Backend AI Integration**: Powered by advanced language models
- **Contextual Responses**: Personalized assistance based on user queries

### 🔐 **Secure User Management**
- **JWT Authentication**: Secure sign-in and sign-up functionality
- **User Profiles**: Personalized vehicle and battery data
- **Data Persistence**: Local storage with secure backend sync

### 🗺️ **Interactive Maps & Navigation**
- **Google Maps Integration**: Seamless map experience
- **Mechanic Markers**: Visual representation of service locations
- **Distance Visualization**: Real-time distance calculations and sorting

## 🏗️ Architecture

This project follows a **clean, scalable architecture** with clear separation of concerns:

- **Services Layer**: Handle business logic and external API calls
- **Hooks Layer**: Manage state and coordinate between services and UI
- **Components Layer**: Reusable, themed UI components
- **Screens Layer**: Screen-level components with enhanced functionality
- **Utils Layer**: Helper functions, validation, and responsive design
- **Types Layer**: Comprehensive TypeScript interfaces and type definitions

### **Enhanced Battery Prediction System**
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
```

For detailed architecture information, see [ARCHITECTURE.md](./ARCHITECTURE.md).

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Expo CLI
- iOS Simulator or Android Emulator (optional)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/VehicleCare.git
   cd VehicleCare
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npx expo start
   ```

### Running the App

In the Expo output, you'll find options to open the app in:

- **Development Build**: Full native functionality
- **Android Emulator**: Android Studio emulator
- **iOS Simulator**: Xcode simulator
- **Expo Go**: Limited sandbox for testing (some features may not work)

## 📁 Project Structure

```
VehicleCare/
├── app/                    # Expo Router screens and navigation
├── components/             # Reusable UI components
│   ├── AppBar/            # Custom app bar components
│   ├── ui/                # Base UI components
│   └── ...                # Feature-specific components
├── screens/                # Screen components with enhanced functionality
│   ├── BatteryMonitoring/ # Advanced battery monitoring
│   ├── Explore/           # Mechanic discovery and maps
│   ├── Chat/              # AI chat interface
│   └── ...                # Other screens
├── services/               # Business logic and API calls
│   ├── batteryService.ts  # Enhanced battery prediction
│   ├── mechanicService.ts # Mechanic discovery with sorting
│   ├── chatService.ts     # AI chat integration
│   └── ...                # Other services
├── hooks/                  # Custom React hooks for state management
├── utils/                  # Utility functions and helpers
├── types/                  # Comprehensive TypeScript interfaces
├── constants/              # Configuration and API constants
├── styles/                 # Styling utilities and responsive design
└── assets/                 # Images, fonts, and static resources
```

## 🔧 Key Technologies

### **Core Framework**
- **React Native**: Cross-platform mobile development
- **Expo**: Development platform and tools
- **TypeScript**: Type-safe JavaScript with comprehensive interfaces

### **Navigation & Routing**
- **Expo Router**: File-based routing with deep linking
- **React Navigation**: Advanced navigation patterns

### **Maps & Location**
- **React Native Maps**: Native map integration
- **Expo Location**: GPS and location services
- **Google Maps API**: Mechanic discovery and navigation

### **Battery & Device**
- **Expo Battery**: Device battery monitoring
- **Custom ML Integration**: Enhanced battery prediction algorithms

### **State Management**
- **React Hooks**: Custom hooks for state management
- **AsyncStorage**: Local data persistence
- **Context API**: Global state management

## 🎯 Enhanced Battery Features

### **Basic Battery Prediction**
```typescript
// Simple battery health assessment
const basicPrediction = await predictBatteryOptimization("Model A", 180);
// Returns: Battery Health, Charging Class, Recommendations
```

### **Enhanced Charging Time Prediction**
```typescript
// Comprehensive charging time calculation
const enhancedPrediction = await predictEnhancedChargingTime({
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

### **Real-time Monitoring**
- **SOC Visualization**: Current state of charge with progress bars
- **Charging Stages**: Time estimates for 80%, 90%, and 100% charge
- **Efficiency Metrics**: Charging efficiency and battery life impact
- **Smart Recommendations**: AI-powered maintenance suggestions

## 🗺️ Mechanic Discovery Features

### **Distance-Based Sorting**
- **Algorithm**: Optimized Timsort implementation (O(n log n))
- **Real-time Calculation**: Haversine formula for accurate distances
- **Multi-source Data**: Google Maps API + local database fallback
- **Offline Support**: Cached mechanic data for offline scenarios

### **Rich Mechanic Information**
- **Contact Details**: Phone numbers and direct calling
- **Ratings & Reviews**: User feedback and ratings
- **Location Services**: Address and GPS coordinates
- **Service Information**: Available services and specializations

## 🎨 UI/UX Features

### **Responsive Design**
- **Adaptive Layouts**: Optimized for all screen sizes
- **Theme Support**: Light/dark mode with custom theming
- **Accessibility**: Screen reader support and high contrast modes

### **Interactive Elements**
- **Haptic Feedback**: Touch feedback for better user experience
- **Smooth Animations**: Fluid transitions and micro-interactions
- **Loading States**: Clear feedback during API calls

## 🔒 Security & Privacy

- **JWT Authentication**: Secure token-based authentication
- **Data Encryption**: Sensitive data encryption in transit and storage
- **Privacy Compliance**: GDPR and privacy regulation compliance
- **Secure Storage**: Encrypted local storage for sensitive data

## 📱 Platform Support

- **iOS**: Native iOS app with full functionality
- **Android**: Native Android app with platform-specific optimizations
- **Cross-platform**: Shared codebase with platform-specific enhancements

## 🚀 Development

### **Code Quality**
- **ESLint**: Code linting and style enforcement
- **TypeScript**: Strict type checking and interfaces
- **Prettier**: Code formatting and consistency

### **Testing**
- **Unit Tests**: Component and utility function testing
- **Integration Tests**: Service and hook testing
- **E2E Tests**: End-to-end user flow testing

### **Performance**
- **Lazy Loading**: On-demand component loading
- **Image Optimization**: Compressed and optimized assets
- **Memory Management**: Efficient state management and cleanup

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](./CONTRIBUTING.md) for details.

### **Development Setup**
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📚 Learn More

### **Expo Resources**
- [Expo Documentation](https://docs.expo.dev/): Comprehensive guides and tutorials
- [Expo Tutorial](https://docs.expo.dev/tutorial/introduction/): Step-by-step learning
- [Expo GitHub](https://github.com/expo/expo): Open source platform

### **React Native Resources**
- [React Native Docs](https://reactnative.dev/): Official documentation
- [React Native Community](https://github.com/react-native-community): Community resources

## 🌟 Community

Join our community of developers and vehicle enthusiasts:

- **GitHub**: [VehicleCare Repository](https://github.com/yourusername/VehicleCare)
- **Discord**: [Expo Community](https://chat.expo.dev)
- **Issues**: Report bugs and request features
- **Discussions**: Share ideas and get help

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](./LICENSE) file for details.

## 🙏 Acknowledgments

- **Expo Team**: For the amazing development platform
- **React Native Community**: For the robust mobile framework
- **Contributors**: All the amazing developers who contributed
- **Users**: For valuable feedback and feature requests

---

**Built with ❤️ for vehicle care and maintenance**
