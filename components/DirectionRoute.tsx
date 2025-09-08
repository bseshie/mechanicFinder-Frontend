// Direction Route component for displaying routes on the map
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import MapViewDirections from 'react-native-maps-directions';
import { GOOGLE_MAPS_CONFIG } from '../constants/api';
import { DirectionRoute as DirectionRouteType, DirectionStep } from '../types/direction';

interface DirectionRouteProps {
    route: DirectionRouteType | null;
    style?: any;
}

// Component for displaying route steps
export const RouteSteps: React.FC<{ route: DirectionRouteType | null }> = ({ route }) => {
    if (!route || !route.legs[0]) {
        return null;
    }

    const steps = route.legs[0].steps;

    return (
        <View style={styles.stepsContainer}>
            {steps.map((step: DirectionStep, index: number) => (
                <View key={index} style={styles.stepItem}>
                    <View style={styles.stepNumber}>
                        <Text style={styles.stepNumberText}>{index + 1}</Text>
                    </View>
                    <View style={styles.stepContent}>
                        <Text style={styles.stepInstruction}>{step.instruction}</Text>
                        <Text style={styles.stepDistance}>
                            {step.distance.text} • {step.duration.text}
                        </Text>
                    </View>
                </View>
            ))}
        </View>
    );
};

// Component for displaying route summary
export const RouteSummary: React.FC<{ route: DirectionRouteType | null }> = ({ route }) => {
    if (!route || !route.legs[0]) {
        return null;
    }

    const leg = route.legs[0];

    return (
        <View style={styles.summaryContainer}>
            <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Distance</Text>
                <Text style={styles.summaryValue}>{leg.distance.text}</Text>
            </View>
            <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Duration</Text>
                <Text style={styles.summaryValue}>{leg.duration.text}</Text>
            </View>
            {leg.duration_in_traffic && (
                <View style={styles.summaryItem}>
                    <Text style={styles.summaryLabel}>With Traffic</Text>
                    <Text style={styles.summaryValue}>{leg.duration_in_traffic.text}</Text>
                </View>
            )}
        </View>
    );
};

// Legacy polyline utility - now replaced by react-native-maps-directions
// Keeping for reference, but no longer used in the main components

// Component for rendering directions using react-native-maps-directions
export const DirectionPolyline: React.FC<{
    origin: { latitude: number; longitude: number };
    destination: { latitude: number; longitude: number };
    strokeColor?: string;
    strokeWidth?: number;
    mode?: 'DRIVING' | 'WALKING' | 'BICYCLING' | 'TRANSIT';
    onReady?: (result: any) => void;
    onError?: (errorMessage: string) => void;
}> = ({
    origin,
    destination,
    strokeColor = "#007AFF",
    strokeWidth = 8,
    mode = "DRIVING",
    onReady,
    onError
}) => {
        return (
            <MapViewDirections
                origin={origin}
                destination={destination}
                apikey={GOOGLE_MAPS_CONFIG.API_KEY}
                strokeWidth={strokeWidth}
                strokeColor={strokeColor}
                mode={mode}
                optimizeWaypoints={true}
                onReady={onReady}
                onError={onError}
                precision="high"
                timePrecision="now"
                language="en"
                resetOnChange={false}
            />
        );
    };

// Component specifically for walking navigation with detailed path using Google's built-in polyline
export const WalkingRoutePolyline: React.FC<{
    origin: { latitude: number; longitude: number };
    destination: { latitude: number; longitude: number };
    strokeColor?: string;
    strokeWidth?: number;
    onReady?: (result: any) => void;
    onError?: (errorMessage: string) => void;
}> = ({
    origin,
    destination,
    strokeColor = "#007AFF",
    strokeWidth = 6,
    onReady,
    onError
}) => {
        return (
            <MapViewDirections
                origin={origin}
                destination={destination}
                apikey={GOOGLE_MAPS_CONFIG.API_KEY}
                strokeWidth={strokeWidth}
                strokeColor={strokeColor}
                mode="WALKING"
                optimizeWaypoints={true}
                onReady={onReady}
                onError={onError}
                precision="high"
                timePrecision="now"
                language="en"
                resetOnChange={false}
            />
        );
    };

// Component for displaying route information
export const DirectionRouteInfo: React.FC<DirectionRouteProps> = ({ route }) => {
    if (!route) {
        return null;
    }

    return (
        <View style={styles.container}>
            <RouteSummary route={route} />
            <RouteSteps route={route} />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    stepsContainer: {
        backgroundColor: 'white',
        borderRadius: 8,
        padding: 16,
        margin: 16,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3.84,
        elevation: 5,
    },
    stepItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    stepNumber: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#4285F4',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    stepNumberText: {
        color: 'white',
        fontSize: 12,
        fontWeight: 'bold',
    },
    stepContent: {
        flex: 1,
    },
    stepInstruction: {
        fontSize: 14,
        color: '#333',
        marginBottom: 4,
    },
    stepDistance: {
        fontSize: 12,
        color: '#666',
    },
    summaryContainer: {
        backgroundColor: 'white',
        borderRadius: 8,
        padding: 16,
        margin: 16,
        flexDirection: 'row',
        justifyContent: 'space-around',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3.84,
        elevation: 5,
    },
    summaryItem: {
        alignItems: 'center',
    },
    summaryLabel: {
        fontSize: 12,
        color: '#666',
        marginBottom: 4,
    },
    summaryValue: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333',
    },
});

// Export the main component
export const DirectionRoute = DirectionRouteInfo;
