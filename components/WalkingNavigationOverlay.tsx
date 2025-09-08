import { WalkingNavigationState, WalkingStep } from '@/hooks/useWalkingNavigation';
import { BORDER_RADIUS, FONT_SIZES, SPACING } from '@/utils/responsive';
import React, { useEffect, useRef } from 'react';
import {
    Animated,
    Dimensions,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';

interface WalkingNavigationOverlayProps {
    visible: boolean;
    navigationState: WalkingNavigationState;
    walkingSteps: WalkingStep[];
    onClose: () => void;
    onSkipStep: () => void;
    onPreviousStep: () => void;
    onStopNavigation: () => void;
}

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export const WalkingNavigationOverlay: React.FC<WalkingNavigationOverlayProps> = ({
    visible,
    navigationState,
    walkingSteps,
    onClose,
    onSkipStep,
    onPreviousStep,
    onStopNavigation,
}) => {
    const slideAnim = useRef(new Animated.Value(screenHeight)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (visible) {
            Animated.parallel([
                Animated.timing(slideAnim, {
                    toValue: 0,
                    duration: 300,
                    useNativeDriver: true,
                }),
                Animated.timing(fadeAnim, {
                    toValue: 1,
                    duration: 300,
                    useNativeDriver: true,
                }),
            ]).start();
        } else {
            Animated.parallel([
                Animated.timing(slideAnim, {
                    toValue: screenHeight,
                    duration: 300,
                    useNativeDriver: true,
                }),
                Animated.timing(fadeAnim, {
                    toValue: 0,
                    duration: 300,
                    useNativeDriver: true,
                }),
            ]).start();
        }
    }, [visible]);

    if (!visible) {
        return null;
    }

    const currentStep = walkingSteps[navigationState.currentStepIndex];
    const nextStep = walkingSteps[navigationState.currentStepIndex + 1];

    return (
        <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
            <StatusBar barStyle="light-content" backgroundColor="rgba(0,0,0,0.8)" />

            {/* Top Status Bar */}
            <View style={styles.statusBar}>
                <View style={styles.statusBarContent}>
                    <Text style={styles.statusBarText}>
                        🚶 Walking Navigation Active
                    </Text>
                    <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                        <Text style={styles.closeButtonText}>✕</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Main Navigation Card */}
            <Animated.View
                style={[
                    styles.navigationCard,
                    { transform: [{ translateY: slideAnim }] }
                ]}
            >
                {/* Progress Bar */}
                <View style={styles.progressContainer}>
                    <View style={styles.progressBar}>
                        <View
                            style={[
                                styles.progressFill,
                                { width: `${navigationState.progress}%` }
                            ]}
                        />
                    </View>
                    <Text style={styles.progressText}>
                        {Math.round(navigationState.progress)}% Complete
                    </Text>
                </View>

                {/* Current Instruction */}
                <View style={styles.instructionContainer}>
                    <View style={styles.stepIndicator}>
                        <Text style={styles.stepNumber}>
                            {navigationState.currentStepIndex + 1}
                        </Text>
                    </View>
                    <View style={styles.instructionContent}>
                        <Text style={styles.currentInstruction}>
                            {navigationState.currentInstruction}
                        </Text>
                        {currentStep && (
                            <Text style={styles.stepDistance}>
                                {currentStep.distance} • {currentStep.duration}
                            </Text>
                        )}
                    </View>
                </View>

                {/* Route Status */}
                <View style={styles.routeStatusContainer}>
                    <View style={styles.routeStatusItem}>
                        <Text style={styles.routeStatusLabel}>Remaining</Text>
                        <Text style={styles.routeStatusValue}>
                            {navigationState.remainingDistance}
                        </Text>
                    </View>
                    <View style={styles.routeStatusItem}>
                        <Text style={styles.routeStatusLabel}>ETA</Text>
                        <Text style={styles.routeStatusValue}>
                            {navigationState.estimatedArrival}
                        </Text>
                    </View>
                    <View style={styles.routeStatusItem}>
                        <Text style={styles.routeStatusLabel}>Status</Text>
                        <Text style={[
                            styles.routeStatusValue,
                            navigationState.isOnRoute ? styles.onRoute : styles.offRoute
                        ]}>
                            {navigationState.isOnRoute ? 'On Route' : 'Off Route'}
                        </Text>
                    </View>
                </View>

                {/* Next Instruction Preview */}
                {nextStep && (
                    <View style={styles.nextInstructionContainer}>
                        <Text style={styles.nextInstructionLabel}>Next:</Text>
                        <Text style={styles.nextInstructionText}>
                            {nextStep.instruction}
                        </Text>
                    </View>
                )}

                {/* Navigation Controls */}
                <View style={styles.controlsContainer}>
                    <TouchableOpacity
                        style={[
                            styles.controlButton,
                            navigationState.currentStepIndex === 0 && styles.controlButtonDisabled
                        ]}
                        onPress={onPreviousStep}
                        disabled={navigationState.currentStepIndex === 0}
                    >
                        <Text style={styles.controlButtonText}>← Previous</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.stopButton}
                        onPress={onStopNavigation}
                    >
                        <Text style={styles.stopButtonText}>Stop Navigation</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[
                            styles.controlButton,
                            navigationState.currentStepIndex >= walkingSteps.length - 1 && styles.controlButtonDisabled
                        ]}
                        onPress={onSkipStep}
                        disabled={navigationState.currentStepIndex >= walkingSteps.length - 1}
                    >
                        <Text style={styles.controlButtonText}>Skip →</Text>
                    </TouchableOpacity>
                </View>

                {/* Step List Preview */}
                <View style={styles.stepsPreviewContainer}>
                    <Text style={styles.stepsPreviewTitle}>Route Steps</Text>
                    <View style={styles.stepsList}>
                        {walkingSteps.slice(0, 3).map((step, index) => (
                            <View
                                key={index}
                                style={[
                                    styles.stepPreviewItem,
                                    index === navigationState.currentStepIndex && styles.currentStepPreview
                                ]}
                            >
                                <View style={styles.stepPreviewNumber}>
                                    <Text style={styles.stepPreviewNumberText}>
                                        {index + 1}
                                    </Text>
                                </View>
                                <Text style={styles.stepPreviewText}>
                                    {step.instruction}
                                </Text>
                            </View>
                        ))}
                        {walkingSteps.length > 3 && (
                            <Text style={styles.moreStepsText}>
                                +{walkingSteps.length - 3} more steps
                            </Text>
                        )}
                    </View>
                </View>
            </Animated.View>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    overlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        zIndex: 1000,
    },
    statusBar: {
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        paddingTop: 50,
        paddingBottom: 10,
    },
    statusBarContent: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: SPACING.L,
    },
    statusBarText: {
        color: '#fff',
        fontSize: FONT_SIZES.M,
        fontWeight: '600',
    },
    closeButton: {
        padding: SPACING.S,
    },
    closeButtonText: {
        color: '#fff',
        fontSize: FONT_SIZES.L,
        fontWeight: '600',
    },
    navigationCard: {
        backgroundColor: '#fff',
        borderTopLeftRadius: BORDER_RADIUS.XL,
        borderTopRightRadius: BORDER_RADIUS.XL,
        padding: SPACING.L,
        marginTop: 'auto',
        maxHeight: screenHeight * 0.8,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: -4,
        },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    progressContainer: {
        marginBottom: SPACING.L,
    },
    progressBar: {
        height: 8,
        backgroundColor: '#f0f0f0',
        borderRadius: 4,
        overflow: 'hidden',
        marginBottom: SPACING.S,
    },
    progressFill: {
        height: '100%',
        backgroundColor: '#007AFF',
        borderRadius: 4,
    },
    progressText: {
        fontSize: FONT_SIZES.S,
        color: '#666',
        textAlign: 'center',
        fontWeight: '500',
    },
    instructionContainer: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: SPACING.L,
        backgroundColor: '#f8f9fa',
        borderRadius: BORDER_RADIUS.L,
        padding: SPACING.M,
    },
    stepIndicator: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#007AFF',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: SPACING.M,
    },
    stepNumber: {
        color: '#fff',
        fontSize: FONT_SIZES.M,
        fontWeight: '600',
    },
    instructionContent: {
        flex: 1,
    },
    currentInstruction: {
        fontSize: FONT_SIZES.L,
        fontWeight: '600',
        color: '#333',
        marginBottom: SPACING.XS,
        lineHeight: FONT_SIZES.L * 1.3,
    },
    stepDistance: {
        fontSize: FONT_SIZES.S,
        color: '#666',
        fontWeight: '500',
    },
    routeStatusContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: SPACING.L,
        backgroundColor: '#f0f8ff',
        borderRadius: BORDER_RADIUS.M,
        padding: SPACING.M,
    },
    routeStatusItem: {
        alignItems: 'center',
        flex: 1,
    },
    routeStatusLabel: {
        fontSize: FONT_SIZES.XS,
        color: '#666',
        marginBottom: SPACING.XS,
        fontWeight: '500',
    },
    routeStatusValue: {
        fontSize: FONT_SIZES.M,
        fontWeight: '600',
        color: '#333',
    },
    onRoute: {
        color: '#28a745',
    },
    offRoute: {
        color: '#dc3545',
    },
    nextInstructionContainer: {
        backgroundColor: '#fff3cd',
        borderRadius: BORDER_RADIUS.M,
        padding: SPACING.M,
        marginBottom: SPACING.L,
        borderLeftWidth: 4,
        borderLeftColor: '#ffc107',
    },
    nextInstructionLabel: {
        fontSize: FONT_SIZES.S,
        color: '#856404',
        fontWeight: '600',
        marginBottom: SPACING.XS,
    },
    nextInstructionText: {
        fontSize: FONT_SIZES.M,
        color: '#856404',
        lineHeight: FONT_SIZES.M * 1.3,
    },
    controlsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SPACING.L,
        gap: SPACING.S,
    },
    controlButton: {
        flex: 1,
        backgroundColor: '#f0f0f0',
        paddingVertical: SPACING.M,
        paddingHorizontal: SPACING.L,
        borderRadius: BORDER_RADIUS.M,
        alignItems: 'center',
    },
    controlButtonDisabled: {
        opacity: 0.5,
    },
    controlButtonText: {
        fontSize: FONT_SIZES.S,
        color: '#666',
        fontWeight: '600',
    },
    stopButton: {
        flex: 2,
        backgroundColor: '#dc3545',
        paddingVertical: SPACING.M,
        paddingHorizontal: SPACING.L,
        borderRadius: BORDER_RADIUS.M,
        alignItems: 'center',
        marginHorizontal: SPACING.S,
    },
    stopButtonText: {
        fontSize: FONT_SIZES.M,
        color: '#fff',
        fontWeight: '600',
    },
    stepsPreviewContainer: {
        backgroundColor: '#f8f9fa',
        borderRadius: BORDER_RADIUS.M,
        padding: SPACING.M,
    },
    stepsPreviewTitle: {
        fontSize: FONT_SIZES.M,
        fontWeight: '600',
        color: '#333',
        marginBottom: SPACING.M,
    },
    stepsList: {
        gap: SPACING.S,
    },
    stepPreviewItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingVertical: SPACING.S,
        paddingHorizontal: SPACING.S,
        borderRadius: BORDER_RADIUS.S,
    },
    currentStepPreview: {
        backgroundColor: '#e3f2fd',
        borderLeftWidth: 3,
        borderLeftColor: '#007AFF',
    },
    stepPreviewNumber: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#007AFF',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: SPACING.S,
    },
    stepPreviewNumberText: {
        color: '#fff',
        fontSize: FONT_SIZES.XS,
        fontWeight: '600',
    },
    stepPreviewText: {
        flex: 1,
        fontSize: FONT_SIZES.S,
        color: '#333',
        lineHeight: FONT_SIZES.S * 1.3,
    },
    moreStepsText: {
        fontSize: FONT_SIZES.S,
        color: '#666',
        textAlign: 'center',
        fontStyle: 'italic',
        marginTop: SPACING.S,
    },
});
