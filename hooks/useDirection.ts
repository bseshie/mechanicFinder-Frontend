// Direction hook for managing directions state and API calls
import { useCallback, useState } from 'react';
import { DirectionService } from '../services/directionService';
import { DirectionPreferences, DirectionRoute, MechanicDirection } from '../types/direction';
import { Location } from '../types/location';
import { Mechanic } from '../types/mechanic';

export const useDirection = () => {
    const [currentRoute, setCurrentRoute] = useState<DirectionRoute | null>(null);
    const [selectedMechanic, setSelectedMechanic] = useState<Mechanic | null>(null);
    const [availableDirections, setAvailableDirections] = useState<MechanicDirection[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [preferences, setPreferences] = useState<DirectionPreferences>(
        DirectionService.getDefaultPreferences()
    );

    /**
     * Get directions to a specific mechanic
     */
    const getDirectionsToMechanic = useCallback(async (
        origin: Location,
        mechanic: Mechanic
    ): Promise<MechanicDirection | null> => {
        setLoading(true);
        setError(null);

        try {
            console.log('useDirection - Getting directions to mechanic:', mechanic.shop_name);
            const direction = await DirectionService.getDirectionsToMechanic(origin, mechanic, preferences);

            if (direction) {
                setCurrentRoute(direction.route);
                setSelectedMechanic(mechanic);
                console.log('useDirection - Directions received:', direction.distanceText, direction.durationText);
            } else {
                setError('Unable to get directions to this mechanic');
            }

            return direction;
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to get directions';
            setError(errorMessage);
            console.error('useDirection - Error getting directions:', err);
            return null;
        } finally {
            setLoading(false);
        }
    }, [preferences]);

    /**
     * Get directions to multiple mechanics
     */
    const getDirectionsToMechanics = useCallback(async (
        origin: Location,
        mechanics: Mechanic[],
        maxMechanics: number = 5
    ): Promise<MechanicDirection[]> => {
        setLoading(true);
        setError(null);

        try {
            console.log('useDirection - Getting directions to multiple mechanics');
            const directions = await DirectionService.getDirectionsToMechanics(
                origin,
                mechanics,
                preferences,
                maxMechanics
            );

            setAvailableDirections(directions);
            console.log('useDirection - Got directions to', directions.length, 'mechanics');

            return directions;
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to get directions';
            setError(errorMessage);
            console.error('useDirection - Error getting directions to mechanics:', err);
            return [];
        } finally {
            setLoading(false);
        }
    }, [preferences]);

    /**
     * Select a mechanic and get directions to it
     */
    const selectMechanic = useCallback(async (mechanic: Mechanic, origin: Location) => {
        console.log('useDirection - Selecting mechanic:', mechanic.shop_name);

        const direction = await getDirectionsToMechanic(origin, mechanic);
        if (direction) {
            setSelectedMechanic(mechanic);
            setCurrentRoute(direction.route);
            return direction;
        }
        return null;
    }, [getDirectionsToMechanic]);

    /**
     * Clear current directions
     */
    const clearDirections = useCallback(() => {
        console.log('useDirection - Clearing directions');
        setCurrentRoute(null);
        setSelectedMechanic(null);
        setAvailableDirections([]);
        setError(null);
    }, []);

    /**
     * Update direction preferences
     */
    const updatePreferences = useCallback((newPreferences: Partial<DirectionPreferences>) => {
        console.log('useDirection - Updating preferences:', newPreferences);
        setPreferences(prev => ({ ...prev, ...newPreferences }));
    }, []);

    /**
     * Get current preferences
     */
    const getPreferences = useCallback(() => {
        return preferences;
    }, [preferences]);

    /**
     * Decode polyline for map rendering
     */
    const decodePolyline = useCallback((encoded: string) => {
        return DirectionService.decodePolyline(encoded);
    }, []);

    /**
     * Get formatted route information
     */
    const getRouteInfo = useCallback(() => {
        if (!currentRoute || !selectedMechanic) {
            return null;
        }

        const leg = currentRoute.legs[0];
        return {
            distance: leg.distance.text,
            duration: leg.duration.text,
            durationInTraffic: leg.duration_in_traffic?.text,
            startAddress: leg.start_address,
            endAddress: leg.end_address,
            steps: leg.steps,
            polylinePoints: currentRoute.overview_polyline.points
        };
    }, [currentRoute, selectedMechanic]);

    /**
     * Check if directions are available for a mechanic
     */
    const hasDirectionsForMechanic = useCallback((mechanicId: number) => {
        return availableDirections.some(direction => direction.mechanic.id === mechanicId);
    }, [availableDirections]);

    /**
     * Get directions for a specific mechanic from available directions
     */
    const getDirectionsForMechanic = useCallback((mechanicId: number) => {
        return availableDirections.find(direction => direction.mechanic.id === mechanicId) || null;
    }, [availableDirections]);

    return {
        // State
        currentRoute,
        selectedMechanic,
        availableDirections,
        loading,
        error,
        preferences,

        // Actions
        getDirectionsToMechanic,
        getDirectionsToMechanics,
        selectMechanic,
        clearDirections,
        updatePreferences,
        getPreferences,

        // Utilities
        decodePolyline,
        getRouteInfo,
        hasDirectionsForMechanic,
        getDirectionsForMechanic,

        // Setters for direct state manipulation (used to prevent infinite loops)
        setCurrentRoute,
        setSelectedMechanic
    };
};
