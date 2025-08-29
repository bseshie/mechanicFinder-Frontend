// Battery prediction types based on actual API documentation
export interface BatteryPredictionRequest {
    "EV Model": string;
    "Charging Duration (min)": number;
}

export interface BatteryPredictionResponse {
    "EV Model": string;
    "Charging Duration (min)": number;
    "Battery Health": "Good" | "Fair" | "Poor";
    "Charging Duration Class": "Fast" | "Normal" | "Slow";
    "Recommendation": string;
}

// Enhanced charging time prediction types
export interface EnhancedChargingTimeRequest {
    "EV Model": string;
    "Charging Duration (min)": number;
    "Charging Mode": "Fast" | "Normal" | "Slow";
    "Battery Type": "Li-ion" | "NiMH" | "Lead-acid" | "Other";
    "SOC (%)": number;
    "Battery Temp (°C)": number;
    "Ambient Temp (°C)": number;
    "Degradation Rate (%)": number;
    "Efficiency (%)": number;
    "Voltage (V)": number;
    "Current (A)": number;
    "Charging Cycles": number;
}

export interface EstimatedChargingTime {
    to_80_percent: number;
    to_90_percent: number;
    to_100_percent: number;
    total_time_minutes: number;
    total_time_hours: number;
}

export interface ChargingEfficiency {
    current_efficiency: number;
    optimal_charging_rate: "Fast" | "Normal" | "Slow";
    battery_life_impact: "Minimal" | "Moderate" | "Significant";
}

export interface EnhancedChargingTimeResponse {
    "EV Model": string;
    "Charging Duration (min)": number;
    "Battery Health": "Good" | "Fair" | "Poor";
    "Charging Duration Class": "Fast" | "Normal" | "Slow";
    "Recommendation": string;
    charging_time_to_100_percent: number;
    current_soc: number;
    estimated_charging_time?: EstimatedChargingTime; // Made optional
    charging_efficiency?: ChargingEfficiency; // Made optional
}

// Legacy types for UI compatibility (can be removed later)
export interface BatteryData {
    level: number;
    isCharging: boolean;
    temperature: number;
    voltage: number;
    health: string;
    estimatedTimeRemaining: string;
    chargeCycles: number;
    lastUpdated: string;
    evModel?: string;
    chargingDuration?: number;
    chargingDurationClass?: string;
    recommendation?: string;

    // Enhanced charging time prediction fields
    enhancedPrediction?: {
        charging_time_to_100_percent: number;
        current_soc: number;
        estimated_charging_time?: EstimatedChargingTime; // Made optional
        charging_efficiency?: ChargingEfficiency; // Made optional
    };
}

export interface BatteryAlert {
    id: string;
    type: 'warning' | 'error' | 'info';
    message: string;
    timestamp: string;
    severity: 'low' | 'medium' | 'high';
}

export interface BatteryHistoryResponse {
    data: BatteryData[];
    period: string;
    totalRecords: number;
}

export interface BatteryState {
    batteryData: BatteryData | null;
    loading: boolean;
    error: string | null;
}
