// Direction types for Google Directions API
import { Location } from './location';
import { Mechanic } from './mechanic';

export interface DirectionStep {
    distance: {
        text: string;
        value: number; // meters
    };
    duration: {
        text: string;
        value: number; // seconds
    };
    instruction: string;
    maneuver?: string;
    polyline: {
        points: string; // encoded polyline
    };
}

export interface DirectionLeg {
    distance: {
        text: string;
        value: number; // meters
    };
    duration: {
        text: string;
        value: number; // seconds
    };
    duration_in_traffic?: {
        text: string;
        value: number; // seconds
    };
    start_address: string;
    end_address: string;
    start_location: {
        lat: number;
        lng: number;
    };
    end_location: {
        lat: number;
        lng: number;
    };
    steps: DirectionStep[];
    traffic_speed_entry: any[];
    via_waypoint: any[];
}

export interface DirectionRoute {
    bounds: {
        northeast: {
            lat: number;
            lng: number;
        };
        southwest: {
            lat: number;
            lng: number;
        };
    };
    copyrights: string;
    fare?: {
        currency: string;
        value: number;
        text: string;
    };
    legs: DirectionLeg[];
    overview_polyline: {
        points: string; // encoded polyline
    };
    summary: string;
    warnings: string[];
    waypoint_order: number[];
}

export interface DirectionResponse {
    routes: DirectionRoute[];
    status: string;
    error_message?: string;
}

export interface MechanicDirection {
    mechanic: Mechanic;
    route: DirectionRoute;
    distanceText: string;
    durationText: string;
    durationInTrafficText?: string;
    polylinePoints: string;
    steps: DirectionStep[];
}

export interface DirectionRequest {
    origin: string | Location;
    destination: string | Location;
    mode?: 'driving' | 'walking' | 'bicycling' | 'transit';
    alternatives?: boolean;
    avoid?: 'tolls' | 'highways' | 'ferries' | 'indoor';
    units?: 'metric' | 'imperial';
    departure_time?: 'now' | number; // timestamp or 'now'
    arrival_time?: number; // timestamp
    traffic_model?: 'best_guess' | 'pessimistic' | 'optimistic';
    transit_mode?: 'bus' | 'subway' | 'train' | 'tram' | 'rail';
    transit_routing_preference?: 'fewer_transfers' | 'less_walking';
}

export interface DirectionPreferences {
    mode: 'driving' | 'walking' | 'bicycling' | 'transit';
    avoid: string[];
    units: 'metric' | 'imperial';
    traffic_model: 'best_guess' | 'pessimistic' | 'optimistic';
}

export interface DirectionState {
    currentRoute: DirectionRoute | null;
    selectedMechanic: Mechanic | null;
    availableDirections: MechanicDirection[];
    loading: boolean;
    error: string | null;
    preferences: DirectionPreferences;
}
