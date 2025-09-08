import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { DirectionRoute } from '../types/direction';
import { Location } from '../types/location';

export interface WalkingStep {
    instruction: string;
    distance: string;
    duration: string;
    maneuver?: string;
    startLocation: Location;
    endLocation: Location;
}

export interface WalkingNavigationState {
    isActive: boolean;
    currentStepIndex: number;
    totalSteps: number;
    progress: number; // 0-100
    remainingDistance: string;
    estimatedArrival: string;
    currentInstruction: string;
    nextInstruction?: string;
    userLocation?: Location;
    isOnRoute: boolean;
    deviationDistance?: number; // meters
}

export interface WalkingNavigationCallbacks {
    onStepCompleted: (stepIndex: number) => void;
    onRouteCompleted: () => void;
    onRouteDeviation: (deviationMeters: number) => void;
    onLocationUpdate: (location: Location) => void;
}

export const useWalkingNavigation = () => {
    const [navigationState, setNavigationState] = useState<WalkingNavigationState>({
        isActive: false,
        currentStepIndex: 0,
        totalSteps: 0,
        progress: 0,
        remainingDistance: '',
        estimatedArrival: '',
        currentInstruction: '',
        nextInstruction: '',
        isOnRoute: true,
    });

    const [walkingSteps, setWalkingSteps] = useState<WalkingStep[]>([]);
    const [route, setRoute] = useState<DirectionRoute | null>(null);
    const [destination, setDestination] = useState<Location | null>(null);

    const locationWatchId = useRef<number | null>(null);
    const navigationInterval = useRef<NodeJS.Timeout | null>(null);
    const callbacks = useRef<WalkingNavigationCallbacks | null>(null);

    /**
     * Start walking navigation
     */
    const startNavigation = useCallback((
        routeData: DirectionRoute,
        destinationLocation: Location,
        userStartLocation: Location,
        navigationCallbacks?: Partial<WalkingNavigationCallbacks>
    ) => {
        console.log('useWalkingNavigation - Starting walking navigation');

        if (!routeData.legs || routeData.legs.length === 0) {
            Alert.alert('Navigation Error', 'Invalid route data');
            return;
        }

        const leg = routeData.legs[0];
        const steps = leg.steps || [];

        // Convert Google Maps steps to our walking steps format
        const walkingStepsData: WalkingStep[] = steps.map((step, index) => ({
            instruction: step.instruction,
            distance: step.distance.text,
            duration: step.duration.text,
            maneuver: step.maneuver,
            startLocation: {
                latitude: leg.start_location.lat,
                longitude: leg.start_location.lng,
                latitudeDelta: 0.01,
                longitudeDelta: 0.01
            },
            endLocation: {
                latitude: leg.end_location.lat,
                longitude: leg.end_location.lng,
                latitudeDelta: 0.01,
                longitudeDelta: 0.01
            }
        }));

        setWalkingSteps(walkingStepsData);
        setRoute(routeData);
        setDestination(destinationLocation);
        callbacks.current = {
            onStepCompleted: navigationCallbacks?.onStepCompleted || (() => { }),
            onRouteCompleted: navigationCallbacks?.onRouteCompleted || (() => { }),
            onRouteDeviation: navigationCallbacks?.onRouteDeviation || (() => { }),
            onLocationUpdate: navigationCallbacks?.onLocationUpdate || (() => { }),
        };

        // Initialize navigation state
        setNavigationState({
            isActive: true,
            currentStepIndex: 0,
            totalSteps: walkingStepsData.length,
            progress: 0,
            remainingDistance: leg.distance.text,
            estimatedArrival: leg.duration.text,
            currentInstruction: walkingStepsData[0]?.instruction || '',
            nextInstruction: walkingStepsData[1]?.instruction,
            userLocation: userStartLocation,
            isOnRoute: true,
        });

        // Start location tracking
        startLocationTracking();

        // Start navigation monitoring
        startNavigationMonitoring();

        console.log('useWalkingNavigation - Navigation started with', walkingStepsData.length, 'steps');
    }, []);

    /**
     * Stop walking navigation
     */
    const stopNavigation = useCallback(() => {
        console.log('useWalkingNavigation - Stopping walking navigation');

        setNavigationState(prev => ({ ...prev, isActive: false }));
        setWalkingSteps([]);
        setRoute(null);
        setDestination(null);
        callbacks.current = null;

        // Stop location tracking
        stopLocationTracking();

        // Stop navigation monitoring
        stopNavigationMonitoring();
    }, []);

    /**
     * Update user location during navigation
     */
    const updateUserLocation = useCallback((newLocation: Location) => {
        if (!navigationState.isActive || !route || !destination) {
            return;
        }

        setNavigationState(prev => ({ ...prev, userLocation: newLocation }));

        // Check if user is on route
        const isOnRoute = checkIfOnRoute(newLocation);
        setNavigationState(prev => ({ ...prev, isOnRoute }));

        // Calculate progress and update step if needed
        updateNavigationProgress(newLocation);

        // Call location update callback
        callbacks.current?.onLocationUpdate(newLocation);
    }, [navigationState.isActive, route, destination]);

    /**
     * Start location tracking
     */
    const startLocationTracking = useCallback(() => {
        if (locationWatchId.current) {
            return; // Already tracking
        }

        // This would integrate with your location service
        // For now, we'll simulate location updates
        console.log('useWalkingNavigation - Starting location tracking');

        // In a real implementation, you would use:
        // locationWatchId.current = navigator.geolocation.watchPosition(
        //     (position) => {
        //         const location = {
        //             latitude: position.coords.latitude,
        //             longitude: position.coords.longitude,
        //             latitudeDelta: 0.01,
        //             longitudeDelta: 0.01
        //         };
        //         updateUserLocation(location);
        //     },
        //     (error) => {
        //         console.error('Location tracking error:', error);
        //     },
        //     {
        //         enableHighAccuracy: true,
        //         timeout: 10000,
        //         maximumAge: 5000
        //     }
        // );
    }, []);

    /**
     * Stop location tracking
     */
    const stopLocationTracking = useCallback(() => {
        if (locationWatchId.current) {
            // navigator.geolocation.clearWatch(locationWatchId.current);
            locationWatchId.current = null;
            console.log('useWalkingNavigation - Stopped location tracking');
        }
    }, []);

    /**
     * Start navigation monitoring
     */
    const startNavigationMonitoring = useCallback(() => {
        if (navigationInterval.current) {
            return; // Already monitoring
        }

        navigationInterval.current = setInterval(() => {
            // Monitor navigation progress
            // This could include checking for route deviations,
            // updating ETA, checking for traffic updates, etc.
        }, 5000) as any; // Check every 5 seconds
    }, []);

    /**
     * Stop navigation monitoring
     */
    const stopNavigationMonitoring = useCallback(() => {
        if (navigationInterval.current) {
            clearInterval(navigationInterval.current);
            navigationInterval.current = null;
            console.log('useWalkingNavigation - Stopped navigation monitoring');
        }
    }, []);

    /**
     * Check if user is on the route
     */
    const checkIfOnRoute = useCallback((userLocation: Location): boolean => {
        if (!walkingSteps.length || !navigationState.currentStepIndex) {
            return true;
        }

        const currentStep = walkingSteps[navigationState.currentStepIndex];
        if (!currentStep) {
            return true;
        }

        // Calculate distance from user to current step's path
        const distanceToStep = calculateDistance(
            userLocation,
            currentStep.startLocation
        );

        // If within 50 meters of the step, consider on route
        return distanceToStep <= 50;
    }, [walkingSteps, navigationState.currentStepIndex]);

    /**
     * Update navigation progress
     */
    const updateNavigationProgress = useCallback((userLocation: Location) => {
        if (!walkingSteps.length) {
            return;
        }

        const currentStepIndex = navigationState.currentStepIndex;
        const currentStep = walkingSteps[currentStepIndex];

        if (!currentStep) {
            return;
        }

        // Check if user has completed current step
        const distanceToStepEnd = calculateDistance(userLocation, currentStep.endLocation);

        if (distanceToStepEnd <= 30) { // Within 30 meters of step end
            // Move to next step
            const nextStepIndex = currentStepIndex + 1;

            if (nextStepIndex < walkingSteps.length) {
                setNavigationState(prev => ({
                    ...prev,
                    currentStepIndex: nextStepIndex,
                    currentInstruction: walkingSteps[nextStepIndex].instruction,
                    nextInstruction: walkingSteps[nextStepIndex + 1]?.instruction,
                    progress: (nextStepIndex / walkingSteps.length) * 100
                }));

                callbacks.current?.onStepCompleted(nextStepIndex);
            } else {
                // Navigation completed
                setNavigationState(prev => ({
                    ...prev,
                    progress: 100,
                    currentInstruction: 'You have arrived at your destination!'
                }));

                callbacks.current?.onRouteCompleted();
                stopNavigation();
            }
        }
    }, [walkingSteps, navigationState.currentStepIndex]);

    /**
     * Calculate distance between two points in meters
     */
    const calculateDistance = useCallback((point1: Location, point2: Location): number => {
        const R = 6371e3; // Earth's radius in meters
        const φ1 = point1.latitude * Math.PI / 180;
        const φ2 = point2.latitude * Math.PI / 180;
        const Δφ = (point2.latitude - point1.latitude) * Math.PI / 180;
        const Δλ = (point2.longitude - point1.longitude) * Math.PI / 180;

        const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return R * c;
    }, []);

    /**
     * Get current navigation instruction
     */
    const getCurrentInstruction = useCallback(() => {
        return navigationState.currentInstruction;
    }, [navigationState.currentInstruction]);

    /**
     * Get next navigation instruction
     */
    const getNextInstruction = useCallback(() => {
        return navigationState.nextInstruction;
    }, [navigationState.nextInstruction]);

    /**
     * Skip to next step manually
     */
    const skipToNextStep = useCallback(() => {
        if (navigationState.currentStepIndex < walkingSteps.length - 1) {
            const nextStepIndex = navigationState.currentStepIndex + 1;
            setNavigationState(prev => ({
                ...prev,
                currentStepIndex: nextStepIndex,
                currentInstruction: walkingSteps[nextStepIndex].instruction,
                nextInstruction: walkingSteps[nextStepIndex + 1]?.instruction,
                progress: (nextStepIndex / walkingSteps.length) * 100
            }));
        }
    }, [navigationState.currentStepIndex, walkingSteps]);

    /**
     * Go back to previous step
     */
    const goToPreviousStep = useCallback(() => {
        if (navigationState.currentStepIndex > 0) {
            const prevStepIndex = navigationState.currentStepIndex - 1;
            setNavigationState(prev => ({
                ...prev,
                currentStepIndex: prevStepIndex,
                currentInstruction: walkingSteps[prevStepIndex].instruction,
                nextInstruction: walkingSteps[prevStepIndex + 1]?.instruction,
                progress: (prevStepIndex / walkingSteps.length) * 100
            }));
        }
    }, [navigationState.currentStepIndex, walkingSteps]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            stopLocationTracking();
            stopNavigationMonitoring();
        };
    }, [stopLocationTracking, stopNavigationMonitoring]);

    return {
        // State
        navigationState,
        walkingSteps,
        route,
        destination,

        // Actions
        startNavigation,
        stopNavigation,
        updateUserLocation,
        skipToNextStep,
        goToPreviousStep,

        // Getters
        getCurrentInstruction,
        getNextInstruction,
    };
};
