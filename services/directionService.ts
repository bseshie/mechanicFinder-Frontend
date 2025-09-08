// Direction service for Google Directions API
import { GOOGLE_MAPS_CONFIG } from '../constants/api';
import { DirectionPreferences, DirectionRequest, DirectionResponse, MechanicDirection } from '../types/direction';
import { Location } from '../types/location';
import { Mechanic } from '../types/mechanic';

export class DirectionService {
    /**
     * Get directions between two points using Google Directions API
     */
    static async getDirections(request: DirectionRequest): Promise<DirectionResponse> {
        try {
            const params = new URLSearchParams();

            // Add origin
            if (typeof request.origin === 'string') {
                params.append('origin', request.origin);
            } else {
                params.append('origin', `${request.origin.latitude},${request.origin.longitude}`);
            }

            // Add destination
            if (typeof request.destination === 'string') {
                params.append('destination', request.destination);
            } else {
                params.append('destination', `${request.destination.latitude},${request.destination.longitude}`);
            }

            // Add optional parameters
            if (request.mode) params.append('mode', request.mode);
            if (request.alternatives) params.append('alternatives', 'true');
            if (request.avoid) params.append('avoid', request.avoid);
            if (request.units) params.append('units', request.units);
            if (request.departure_time) {
                if (request.departure_time === 'now') {
                    params.append('departure_time', 'now');
                } else {
                    params.append('departure_time', request.departure_time.toString());
                }
            }
            if (request.arrival_time) params.append('arrival_time', request.arrival_time.toString());
            if (request.traffic_model) params.append('traffic_model', request.traffic_model);
            if (request.transit_mode) params.append('transit_mode', request.transit_mode);
            if (request.transit_routing_preference) params.append('transit_routing_preference', request.transit_routing_preference);

            // Add API key
            params.append('key', GOOGLE_MAPS_CONFIG.API_KEY);

            const url = `${GOOGLE_MAPS_CONFIG.DIRECTIONS_API_BASE_URL}?${params.toString()}`;
            console.log('DirectionService - Requesting directions:', url);

            const response = await fetch(url);
            const data: DirectionResponse = await response.json();

            if (data.status !== 'OK') {
                throw new Error(data.error_message || `Directions API error: ${data.status}`);
            }

            console.log('DirectionService - Directions received successfully');
            return data;

        } catch (error) {
            console.error('DirectionService - Error getting directions:', error);
            throw error;
        }
    }

    /**
     * Get directions to a specific mechanic
     */
    static async getDirectionsToMechanic(
        origin: Location,
        mechanic: Mechanic,
        preferences: DirectionPreferences
    ): Promise<MechanicDirection | null> {
        try {
            const request: DirectionRequest = {
                origin,
                destination: {
                    latitude: mechanic.latitude,
                    longitude: mechanic.longitude,
                    latitudeDelta: 0.01,
                    longitudeDelta: 0.01
                },
                mode: preferences.mode,
                avoid: preferences.avoid.length > 0 ? preferences.avoid.join('|') as any : undefined,
                units: preferences.units,
                departure_time: 'now',
                traffic_model: preferences.traffic_model
            };

            const response = await this.getDirections(request);

            if (response.routes.length === 0) {
                throw new Error('No routes found');
            }

            const route = response.routes[0];
            const leg = route.legs[0];

            const mechanicDirection: MechanicDirection = {
                mechanic,
                route,
                distanceText: leg.distance.text,
                durationText: leg.duration.text,
                durationInTrafficText: leg.duration_in_traffic?.text,
                polylinePoints: route.overview_polyline.points,
                steps: leg.steps
            };

            return mechanicDirection;

        } catch (error) {
            console.error('DirectionService - Error getting directions to mechanic:', error);
            return null;
        }
    }

    /**
     * Get directions to multiple mechanics
     */
    static async getDirectionsToMechanics(
        origin: Location,
        mechanics: Mechanic[],
        preferences: DirectionPreferences,
        maxMechanics: number = 5
    ): Promise<MechanicDirection[]> {
        try {
            console.log(`DirectionService - Getting directions to ${Math.min(mechanics.length, maxMechanics)} mechanics`);

            const limitedMechanics = mechanics.slice(0, maxMechanics);
            const directionsPromises = limitedMechanics.map(mechanic =>
                this.getDirectionsToMechanic(origin, mechanic, preferences)
            );

            const results = await Promise.allSettled(directionsPromises);
            const successfulDirections: MechanicDirection[] = [];

            results.forEach((result, index) => {
                if (result.status === 'fulfilled' && result.value) {
                    successfulDirections.push(result.value);
                } else {
                    console.warn(`DirectionService - Failed to get directions to ${limitedMechanics[index].shop_name}`);
                }
            });

            // Sort by duration (fastest first)
            successfulDirections.sort((a, b) => {
                const durationA = a.route.legs[0].duration.value;
                const durationB = b.route.legs[0].duration.value;
                return durationA - durationB;
            });

            console.log(`DirectionService - Successfully got directions to ${successfulDirections.length} mechanics`);
            return successfulDirections;

        } catch (error) {
            console.error('DirectionService - Error getting directions to mechanics:', error);
            return [];
        }
    }

    /**
     * Decode polyline points for map rendering using Google's built-in algorithm
     */
    static decodePolyline(encoded: string): Array<{ lat: number; lng: number }> {
        if (!encoded || encoded.length === 0) {
            return [];
        }

        const poly: Array<{ lat: number; lng: number }> = [];
        let index = 0, len = encoded.length;
        let lat = 0, lng = 0;

        try {
            while (index < len) {
                let shift = 0, result = 0;

                // Decode latitude
                do {
                    if (index >= len) break;
                    let b = encoded.charCodeAt(index++) - 63;
                    result |= (b & 0x1f) << shift;
                    shift += 5;
                } while (result >= 0x20);

                let dlat = ((result & 1) ? ~(result >> 1) : (result >> 1));
                lat += dlat;

                shift = 0;
                result = 0;

                // Decode longitude
                do {
                    if (index >= len) break;
                    let b = encoded.charCodeAt(index++) - 63;
                    result |= (b & 0x1f) << shift;
                    shift += 5;
                } while (result >= 0x20);

                let dlng = ((result & 1) ? ~(result >> 1) : (result >> 1));
                lng += dlng;

                poly.push({
                    lat: lat / 1e5,
                    lng: lng / 1e5
                });
            }
        } catch (error) {
            console.error('DirectionService - Error decoding polyline:', error);
            return [];
        }

        return poly;
    }


    /**
     * Get default direction preferences
     */
    static getDefaultPreferences(): DirectionPreferences {
        return {
            mode: 'driving',
            avoid: [],
            units: 'metric',
            traffic_model: 'best_guess'
        };
    }

    /**
     * Validate direction request
     */
    static validateRequest(request: DirectionRequest): boolean {
        if (!request.origin || !request.destination) {
            return false;
        }

        if (request.mode && !['driving', 'walking', 'bicycling', 'transit'].includes(request.mode)) {
            return false;
        }

        if (request.units && !['metric', 'imperial'].includes(request.units)) {
            return false;
        }

        return true;
    }
}
