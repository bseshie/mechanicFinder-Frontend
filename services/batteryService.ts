import { API_CONFIG, ENDPOINTS } from '@/constants/api';
import {
    BatteryAlert,
    BatteryData,
    BatteryHistoryResponse,
    BatteryPredictionRequest,
    BatteryPredictionResponse,
    ChargingEfficiency,
    EnhancedChargingTimeRequest,
    EnhancedChargingTimeResponse,
    EstimatedChargingTime
} from '@/types/battery';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Battery service using actual backend API
class BatteryService {
    private baseURL = API_CONFIG.BACKEND_BASE_URL;

    /**
     * Predict battery health and charging duration using actual backend API
     */
    async predictBatteryOptimization(evModel: string, chargingDuration: number): Promise<BatteryPredictionResponse> {
        try {
            console.log('BatteryService - Predicting battery optimization for:', evModel, chargingDuration);

            const requestBody: BatteryPredictionRequest = {
                "EV Model": evModel,
                "Charging Duration (min)": chargingDuration
            };

            console.log('BatteryService - Request body:', JSON.stringify(requestBody));

            const response = await fetch(`${this.baseURL}${ENDPOINTS.BATTERY_PREDICT}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'ngrok-skip-browser-warning': 'true',
                },
                body: JSON.stringify(requestBody),
            });

            console.log(`BatteryService - Response status: ${response.status}`);

            if (!response.ok) {
                let errorMessage = `Request failed with status ${response.status}`;
                try {
                    const errorData = await response.text();
                    console.log('BatteryService - Error response:', errorData);
                    errorMessage = errorData || errorMessage;
                } catch (parseError) {
                    console.log('BatteryService - Could not parse error response');
                }
                throw new Error(errorMessage);
            }

            const responseText = await response.text();
            console.log('BatteryService - Raw response:', responseText);

            const data: BatteryPredictionResponse = JSON.parse(responseText);
            console.log('BatteryService - Parsed prediction result:', data);

            return data;

        } catch (error: any) {
            console.error('BatteryService - Error:', error.message);
            throw error instanceof Error ? error : new Error('Failed to predict battery optimization');
        }
    }

    /**
     * Enhanced charging time prediction with detailed battery parameters
     */
    async predictEnhancedChargingTime(requestData: EnhancedChargingTimeRequest): Promise<EnhancedChargingTimeResponse> {
        try {
            console.log('BatteryService - Enhanced charging time prediction for:', requestData["EV Model"]);

            console.log('BatteryService - Enhanced request body:', JSON.stringify(requestData));

            const response = await fetch(`${this.baseURL}${ENDPOINTS.BATTERY_PREDICT}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'ngrok-skip-browser-warning': 'true',
                },
                body: JSON.stringify(requestData),
            });

            console.log(`BatteryService - Enhanced response status: ${response.status}`);

            if (!response.ok) {
                let errorMessage = `Enhanced prediction request failed with status ${response.status}`;
                try {
                    const errorData = await response.text();
                    console.log('BatteryService - Enhanced error response:', errorData);
                    errorMessage = errorData || errorMessage;
                } catch (parseError) {
                    console.log('BatteryService - Could not parse enhanced error response');
                }
                throw new Error(errorMessage);
            }

            const responseText = await response.text();
            console.log('BatteryService - Enhanced raw response:', responseText);

            const data: EnhancedChargingTimeResponse = JSON.parse(responseText);
            console.log('BatteryService - Enhanced parsed prediction result:', data);

            return data;
        } catch (error: any) {
            console.error('BatteryService - Enhanced prediction error:', error.message);
            throw error instanceof Error ? error : new Error('Failed to predict enhanced charging time');
        }
    }

    /**
     * Get battery status with prediction data
     */
    async getBatteryStatus(vehicleId?: string, evModel?: string): Promise<BatteryData | null> {
        try {
            // Only get cached prediction data - no mock data generation
            const cachedData = await this.getCachedPredictionData();
            const enhancedData = await this.getCachedEnhancedPredictionData();

            if (cachedData) {
                console.log('BatteryService - Using cached prediction data:', cachedData);

                // Build battery data from cached prediction only
                const batteryData: BatteryData = {
                    level: 0, // Not available from prediction API
                    isCharging: false, // Not available from prediction API
                    temperature: 0, // Not available from prediction API
                    voltage: 0, // Not available from prediction API
                    health: cachedData.prediction["Battery Health"],
                    estimatedTimeRemaining: '', // Not available from prediction API
                    chargeCycles: 0, // Not available from prediction API
                    lastUpdated: cachedData.timestamp,
                    evModel: cachedData.vehicleInfo?.evModel || 'Unknown',
                    chargingDuration: cachedData.vehicleInfo?.chargingDuration,
                    chargingDurationClass: cachedData.prediction["Charging Duration Class"],
                    recommendation: cachedData.prediction["Recommendation"],

                    // Include enhanced prediction data if available and complete
                    enhancedPrediction: enhancedData && this.isValidEnhancedPrediction(enhancedData) ? {
                        charging_time_to_100_percent: enhancedData.charging_time_to_100_percent || 0,
                        current_soc: enhancedData.current_soc || 0,
                        estimated_charging_time: enhancedData.estimated_charging_time || this.calculateEstimatedChargingTime(enhancedData),
                        charging_efficiency: enhancedData.charging_efficiency || this.calculateDefaultChargingEfficiency(enhancedData)
                    } : undefined
                };

                return batteryData;
            }

            // Return null if no cached data available
            console.log('BatteryService - No cached prediction data available');
            return null;
        } catch (error) {
            console.error('Error fetching battery status:', error);
            throw new Error('Failed to fetch battery status');
        }
    }

    /**
     * Validate that enhanced prediction data has all required fields
     */
    private isValidEnhancedPrediction(data: any): boolean {
        return data &&
            typeof data.charging_time_to_100_percent === 'number' &&
            typeof data.current_soc === 'number';
        // Note: estimated_charging_time and charging_efficiency are now optional
    }

    /**
     * Cache enhanced charging time prediction data
     */
    async cacheEnhancedChargingTimePrediction(predictionData: EnhancedChargingTimeResponse): Promise<void> {
        try {
            console.log('BatteryService - Caching enhanced prediction data:', JSON.stringify(predictionData, null, 2));

            const cacheData = {
                prediction: predictionData,
                timestamp: new Date().toISOString()
            };

            await AsyncStorage.setItem('enhancedChargingTimePrediction', JSON.stringify(cacheData));
            console.log('Enhanced charging time prediction cached successfully');
        } catch (error) {
            console.error('Error caching enhanced charging time prediction:', error);
        }
    }

    /**
     * Get cached enhanced charging time prediction data
     */
    private async getCachedEnhancedPredictionData(): Promise<EnhancedChargingTimeResponse | null> {
        try {
            const cachedData = await AsyncStorage.getItem('enhancedChargingTimePrediction');

            if (cachedData) {
                const parsedData = JSON.parse(cachedData);
                const hoursSinceCache = (Date.now() - new Date(parsedData.timestamp).getTime()) / (1000 * 60 * 60);

                // Cache is valid for 24 hours
                if (hoursSinceCache < 24) {
                    console.log('BatteryService - Using cached enhanced prediction data:', JSON.stringify(parsedData.prediction, null, 2));
                    console.log('BatteryService - Enhanced data structure check:', {
                        hasChargingTime: !!parsedData.prediction.charging_time_to_100_percent,
                        hasCurrentSoc: !!parsedData.prediction.current_soc,
                        hasEstimatedChargingTime: !!parsedData.prediction.estimated_charging_time,
                        hasChargingEfficiency: !!parsedData.prediction.charging_efficiency,
                        estimatedChargingTimeKeys: parsedData.prediction.estimated_charging_time ? Object.keys(parsedData.prediction.estimated_charging_time) : 'undefined',
                        chargingEfficiencyKeys: parsedData.prediction.charging_efficiency ? Object.keys(parsedData.prediction.charging_efficiency) : 'undefined'
                    });
                    return parsedData.prediction;
                } else {
                    console.log('BatteryService - Cached enhanced prediction data is too old:', hoursSinceCache.toFixed(1), 'hours');
                }
            }
            return null;
        } catch (error) {
            console.error('Error getting cached enhanced prediction data:', error);
            return null;
        }
    }

    /**
     * Get cached prediction data from AsyncStorage
     */
    private async getCachedPredictionData(): Promise<any> {
        try {
            const cachedPrediction = await AsyncStorage.getItem('batteryPrediction');
            const cachedTimestamp = await AsyncStorage.getItem('predictionTimestamp');
            const cachedVehicleData = await AsyncStorage.getItem('vehicleData');

            if (cachedPrediction && cachedTimestamp) {
                const prediction = JSON.parse(cachedPrediction);
                const timestamp = new Date(cachedTimestamp);
                const now = new Date();
                const hoursSinceCache = (now.getTime() - timestamp.getTime()) / (1000 * 60 * 60);

                // Return cached data if less than 24 hours old
                if (hoursSinceCache < 24) {
                    const vehicleInfo = cachedVehicleData ? JSON.parse(cachedVehicleData) : null;
                    return {
                        prediction,
                        timestamp: cachedTimestamp,
                        vehicleInfo,
                        hoursOld: hoursSinceCache.toFixed(1)
                    };
                } else {
                    console.log('BatteryService - Cached prediction data is too old:', hoursSinceCache.toFixed(1), 'hours');
                }
            }
            return null;
        } catch (error) {
            console.error('Error getting cached prediction data:', error);
            return null;
        }
    }

    /**
     * Get battery history from backend
     * TODO: Implement when backend endpoint is ready
     */
    async getBatteryHistory(period: '24h' | '7d' | '30d' = '24h'): Promise<BatteryHistoryResponse> {
        try {
            // Mock implementation for now - no backend endpoint available
            await new Promise(resolve => setTimeout(resolve, 800));

            const mockHistory: BatteryHistoryResponse = {
                data: Array.from({ length: 24 }, (_, i) => ({
                    level: 80 + Math.random() * 20,
                    temperature: 25 + Math.random() * 10,
                    voltage: 12.5 + Math.random() * 1,
                    isCharging: Math.random() > 0.7,
                    health: 'Good',
                    estimatedTimeRemaining: '2 hours',
                    chargeCycles: 150,
                    lastUpdated: new Date(Date.now() - i * 60 * 60 * 1000).toISOString()
                })),
                period,
                totalRecords: 24
            };

            return mockHistory;
        } catch (error) {
            console.error('Error fetching battery history:', error);
            throw new Error('Failed to fetch battery history');
        }
    }

    /**
     * Get battery alerts from backend
     * TODO: Implement when backend endpoint is ready
     */
    async getBatteryAlerts(): Promise<BatteryAlert[]> {
        try {
            // Mock implementation for now - no backend endpoint available
            const mockAlerts: BatteryAlert[] = [
                {
                    id: 'temp-warning-1',
                    type: 'warning',
                    message: 'Battery temperature is higher than normal',
                    timestamp: new Date().toISOString(),
                    severity: 'medium'
                }
            ];

            return mockAlerts;
        } catch (error) {
            console.error('Error fetching battery alerts:', error);
            throw new Error('Failed to fetch battery alerts');
        }
    }

    /**
     * Get battery recommendations based on prediction data
     */
    async getBatteryRecommendations(batteryData: BatteryData): Promise<string[]> {
        try {
            const recommendations: string[] = [];

            // Add recommendation from prediction if available
            if (batteryData.recommendation) {
                recommendations.push(batteryData.recommendation);
            }

            // Add general recommendations based on current data
            if (batteryData.level < 30) {
                recommendations.push('⚠️ Battery level is low. Consider charging soon.');
            }
            if (batteryData.temperature > 30) {
                recommendations.push('🌡️ Battery temperature is high. Avoid extreme conditions.');
            }
            if (batteryData.health === 'Poor') {
                recommendations.push('🔧 Battery health is poor. Consider maintenance.');
            }
            if (batteryData.chargingDurationClass === 'Fast') {
                recommendations.push('⚡ Fast charging detected. Monitor battery temperature.');
            }
            if (batteryData.chargingDurationClass === 'Slow') {
                recommendations.push('🐌 Slow charging detected. Check charging equipment.');
            }

            return recommendations.length > 0 ? recommendations : ['✅ Battery is operating normally.'];

        } catch (error) {
            console.error('Error getting battery recommendations:', error);
            return ['Unable to load recommendations at this time.'];
        }
    }

    /**
     * Calculate estimated charging time from available data
     */
    private calculateEstimatedChargingTime(data: any): EstimatedChargingTime {
        const totalTime = data.charging_time_to_100_percent || 0;
        const currentSoc = data.current_soc || 0;

        // Calculate remaining time to each milestone
        const remainingTime = totalTime * (1 - (currentSoc / 100));

        return {
            to_80_percent: Math.round(remainingTime * 0.8),
            to_90_percent: Math.round(remainingTime * 0.9),
            to_100_percent: totalTime,
            total_time_minutes: totalTime,
            total_time_hours: totalTime / 60
        };
    }

    /**
     * Calculate default charging efficiency from available data
     */
    private calculateDefaultChargingEfficiency(data: any): ChargingEfficiency {
        // Determine optimal charging rate based on charging duration class
        const chargingClass = data["Charging Duration Class"];
        let optimalRate: "Fast" | "Normal" | "Slow" = "Normal";
        let batteryLifeImpact: "Minimal" | "Moderate" | "Significant" = "Minimal";

        if (chargingClass === "Fast") {
            optimalRate = "Fast";
            batteryLifeImpact = "Moderate";
        } else if (chargingClass === "Slow") {
            optimalRate = "Slow";
            batteryLifeImpact = "Minimal";
        }

        return {
            current_efficiency: 95.0, // Default efficiency
            optimal_charging_rate: optimalRate,
            battery_life_impact: batteryLifeImpact
        };
    }
}

export const batteryService = new BatteryService();
