// Direction Route component for displaying routes on the map
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Polyline } from 'react-native-maps';
import { DirectionService } from '../services/directionService';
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

// Utility function to get polyline coordinates for map rendering
export const getRoutePolylineCoordinates = (route: DirectionRouteType | null) => {
    if (!route) {
        return [];
    }

    // Decode the polyline points
    const polylinePoints = DirectionService.decodePolyline(route.overview_polyline.points);

    console.log('getRoutePolylineCoordinates - Raw polyline points:', polylinePoints);

    // Check if the decoded coordinates look reasonable (should be around the route bounds)
    const firstPoint = polylinePoints[0];
    const lastPoint = polylinePoints[polylinePoints.length - 1];

    // If coordinates are very small (likely wrong), create a simple line from start to end
    if (Math.abs(firstPoint.lat) < 1 && Math.abs(firstPoint.lng) < 1) {
        console.warn('getRoutePolylineCoordinates - Decoded coordinates seem wrong, creating simple line');

        if (route.legs && route.legs[0]) {
            const startLocation = route.legs[0].start_location;
            const endLocation = route.legs[0].end_location;

            if (startLocation && endLocation) {
                return [
                    { latitude: startLocation.lat, longitude: startLocation.lng },
                    { latitude: endLocation.lat, longitude: endLocation.lng }
                ];
            }
        }
    }

    // Convert to the format expected by react-native-maps
    return polylinePoints.map(point => ({
        latitude: point.lat,
        longitude: point.lng
    }));
};

// Component for rendering polyline within MapView
export const DirectionPolyline: React.FC<{ route: DirectionRouteType | null }> = ({ route }) => {
    if (!route) {
        console.log('DirectionPolyline - No route provided');
        return null;
    }

    console.log('DirectionPolyline - Route received:', route);
    console.log('DirectionPolyline - Route overview_polyline:', route.overview_polyline);

    const coordinates = getRoutePolylineCoordinates(route);
    console.log('DirectionPolyline - Decoded coordinates:', coordinates);

    // Don't render if we don't have enough coordinates
    if (coordinates.length < 2) {
        console.log('DirectionPolyline - Not enough coordinates to render route (need at least 2, got', coordinates.length, ')');
        return null;
    }

    // Validate coordinates are within reasonable bounds
    const validCoordinates = coordinates.filter(coord =>
        coord.latitude >= -90 && coord.latitude <= 90 &&
        coord.longitude >= -180 && coord.longitude <= 180
    );

    if (validCoordinates.length !== coordinates.length) {
        console.warn('DirectionPolyline - Some coordinates were invalid and filtered out');
    }

    if (validCoordinates.length < 2) {
        console.log('DirectionPolyline - Not enough valid coordinates to render route');
        return null;
    }

    console.log('DirectionPolyline - Rendering route with', validCoordinates.length, 'valid coordinates');
    console.log('DirectionPolyline - First coordinate:', validCoordinates[0]);
    console.log('DirectionPolyline - Last coordinate:', validCoordinates[validCoordinates.length - 1]);

    return (
        <Polyline
            coordinates={validCoordinates}
            strokeColor="#007AFF"
            strokeWidth={6}
            zIndex={2}
            lineCap="round"
            lineJoin="round"
            geodesic={true}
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
