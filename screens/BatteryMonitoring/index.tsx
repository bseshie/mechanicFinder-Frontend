import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Colors } from '@/constants/Colors';
import { useBattery } from '@/hooks/useBattery';
import { EnhancedChargingTimeRequest } from '@/types/battery';
import {
    BORDER_RADIUS,
    FONT_SIZES,
    PADDING,
    SPACING,
    isMediumScreen,
    isSmallScreen
} from '@/utils/responsive';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function BatteryMonitoringScreen() {
    const insets = useSafeAreaInsets();
    const {
        batteryData,
        loading,
        error,
        recommendations,
        refreshBatteryData,
        clearError,
        predictEnhancedChargingTime
    } = useBattery();

    const [showEnhancedForm, setShowEnhancedForm] = useState(false);
    const [enhancedFormData, setEnhancedFormData] = useState<EnhancedChargingTimeRequest>({
        "EV Model": "",
        "Charging Duration (min)": 0,
        "Charging Mode": "Normal",
        "Battery Type": "Li-ion",
        "SOC (%)": 0,
        "Battery Temp (°C)": 0,
        "Ambient Temp (°C)": 0,
        "Degradation Rate (%)": 0,
        "Efficiency (%)": 0,
        "Voltage (V)": 0,
        "Current (A)": 0,
        "Charging Cycles": 0
    });
    const [enhancedPredictionLoading, setEnhancedPredictionLoading] = useState(false);

    const getBatteryLevelColor = (level: number) => {
        if (level > 60) return '#4CAF50';
        if (level > 30) return '#FF9800';
        return '#F44336';
    };

    const getHealthColor = (health: string) => {
        switch (health) {
            case 'Good': return '#4CAF50';
            case 'Fair': return '#FF9800';
            case 'Poor': return '#F44336';
            default: return Colors.light.text;
        }
    };

    const handleEnhancedPrediction = async () => {
        try {
            // Pre-fill form with existing data if available
            if (batteryData) {
                setEnhancedFormData({
                    "EV Model": batteryData.evModel || "",
                    "Charging Duration (min)": batteryData.chargingDuration || 100,
                    "Charging Mode": "Normal",
                    "Battery Type": "Li-ion",
                    "SOC (%)": 14.0, // Default starting SOC
                    "Battery Temp (°C)": batteryData.temperature || 25.0,
                    "Ambient Temp (°C)": 22.0, // Default ambient temperature
                    "Degradation Rate (%)": 8.0, // Default degradation rate
                    "Efficiency (%)": 98.5, // Default efficiency
                    "Voltage (V)": batteryData.voltage || 400.0,
                    "Current (A)": 50.0, // Default current
                    "Charging Cycles": 250 // Default charging cycles
                });
            } else {
                // Set reasonable defaults if no battery data
                setEnhancedFormData({
                    "EV Model": "",
                    "Charging Duration (min)": 100,
                    "Charging Mode": "Normal",
                    "Battery Type": "Li-ion",
                    "SOC (%)": 14.0,
                    "Battery Temp (°C)": 25.0,
                    "Ambient Temp (°C)": 22.0,
                    "Degradation Rate (%)": 8.0,
                    "Efficiency (%)": 98.5,
                    "Voltage (V)": 400.0,
                    "Current (A)": 50.0,
                    "Charging Cycles": 250
                });
            }
            setShowEnhancedForm(true);
        } catch (error) {
            console.error('Error preparing enhanced prediction form:', error);
        }
    };

    const submitEnhancedPrediction = async () => {
        try {
            // Validate form data
            if (!enhancedFormData["EV Model"] || enhancedFormData["Charging Duration (min)"] <= 0) {
                Alert.alert('Validation Error', 'Please fill in all required fields correctly.');
                return;
            }

            setEnhancedPredictionLoading(true);
            const result = await predictEnhancedChargingTime(enhancedFormData);
            setEnhancedPredictionLoading(false);

            if (result) {
                // Cache the enhanced prediction
                const { batteryService } = await import('@/services/batteryService');
                await batteryService.cacheEnhancedChargingTimePrediction(result);

                Alert.alert(
                    'Enhanced Prediction Complete!',
                    `Charging time to 100%: ${result.charging_time_to_100_percent} minutes\n\n${result.Recommendation}`,
                    [
                        {
                            text: 'OK', onPress: () => {
                                setShowEnhancedForm(false);
                                refreshBatteryData(); // Refresh to show new data
                            }
                        }
                    ]
                );
            } else {
                Alert.alert('Error', 'Failed to get enhanced charging time prediction. Please try again.');
            }
        } catch (error) {
            console.error('Enhanced prediction error:', error);
            Alert.alert('Error', 'Failed to get enhanced charging time prediction. Please check your connection and try again.');
        }
    };

    return (
        <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                <ThemedText type="title" style={styles.title}>
                    Battery Monitoring
                </ThemedText>

                <ThemedText style={styles.subtitle}>
                    Monitor your vehicle's battery health and performance
                </ThemedText>

                <TouchableOpacity
                    style={styles.refreshButton}
                    onPress={() => refreshBatteryData()}
                    disabled={loading}
                >
                    <Text style={styles.refreshButtonText}>
                        {loading ? 'Updating...' : 'Refresh Battery Data'}
                    </Text>
                </TouchableOpacity>

                {/* Enhanced Prediction Button - Only show if we have basic prediction data */}
                {batteryData?.recommendation && !batteryData?.enhancedPrediction && (
                    <TouchableOpacity
                        style={styles.enhancedPredictionButton}
                        onPress={handleEnhancedPrediction}
                        disabled={enhancedPredictionLoading}
                    >
                        <Text style={styles.enhancedPredictionButtonText}>
                            {enhancedPredictionLoading ? '⏳ Loading...' : '🔋 Get Enhanced Charging Time Prediction'}
                        </Text>
                    </TouchableOpacity>
                )}

                {error && (
                    <View style={styles.errorContainer}>
                        <Text style={styles.errorText}>{error}</Text>
                        <TouchableOpacity onPress={clearError} style={styles.errorButton}>
                            <Text style={styles.errorButtonText}>Dismiss</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {batteryData ? (
                    <View style={styles.dataContainer}>
                        {/* Battery Level Card - Only show if we have actual data */}
                        {batteryData.level > 0 && (
                            <View style={styles.modernCard}>
                                <View style={styles.cardHeader}>
                                    <View style={styles.cardIconContainer}>
                                        <Text style={styles.cardIcon}>🔋</Text>
                                    </View>
                                    <View style={styles.cardHeaderText}>
                                        <ThemedText type="subtitle" style={styles.modernCardTitle}>
                                            Battery Level
                                        </ThemedText>
                                        <Text style={styles.cardSubtitle}>
                                            {batteryData.isCharging ? 'Charging in progress' : 'Running on battery power'}
                                        </Text>
                                    </View>
                                </View>

                                <View style={styles.levelContainer}>
                                    <Text style={[
                                        styles.levelText,
                                        { color: getBatteryLevelColor(batteryData.level) }
                                    ]}>
                                        {batteryData.level}%
                                    </Text>
                                    <View style={styles.modernLevelBar}>
                                        <View
                                            style={[
                                                styles.modernLevelFill,
                                                {
                                                    width: `${batteryData.level}%`,
                                                    backgroundColor: getBatteryLevelColor(batteryData.level)
                                                }
                                            ]}
                                        />
                                    </View>
                                    <Text style={styles.chargingStatus}>
                                        {batteryData.isCharging ? '🔌 Charging' : '🔋 On Battery'}
                                    </Text>
                                </View>
                            </View>
                        )}

                        {/* Battery Details Grid - Only show if we have actual sensor data */}
                        {(batteryData.temperature > 0 || batteryData.voltage > 0 || batteryData.chargeCycles > 0) && (
                            <View style={styles.modernCard}>
                                <View style={styles.cardHeader}>
                                    <View style={styles.cardIconContainer}>
                                        <Text style={styles.cardIcon}>📊</Text>
                                    </View>
                                    <ThemedText type="subtitle" style={styles.modernCardTitle}>
                                        Battery Metrics
                                    </ThemedText>
                                </View>

                                <View style={styles.modernDetailsGrid}>
                                    {batteryData.temperature > 0 && (
                                        <View style={styles.modernDetailCard}>
                                            <View style={styles.detailIconContainer}>
                                                <Text style={styles.detailIcon}>🌡️</Text>
                                            </View>
                                            <Text style={styles.modernDetailLabel}>Temperature</Text>
                                            <Text style={styles.modernDetailValue}>
                                                {batteryData.temperature.toFixed(1)}°C
                                            </Text>
                                        </View>
                                    )}

                                    {batteryData.voltage > 0 && (
                                        <View style={styles.modernDetailCard}>
                                            <View style={styles.detailIconContainer}>
                                                <Text style={styles.detailIcon}>⚡</Text>
                                            </View>
                                            <Text style={styles.modernDetailLabel}>Voltage</Text>
                                            <Text style={styles.modernDetailValue}>
                                                {batteryData.voltage.toFixed(1)}V
                                            </Text>
                                        </View>
                                    )}

                                    {batteryData.health && (
                                        <View style={styles.modernDetailCard}>
                                            <View style={styles.detailIconContainer}>
                                                <Text style={styles.detailIcon}>❤️</Text>
                                            </View>
                                            <Text style={styles.modernDetailLabel}>Health</Text>
                                            <Text style={[
                                                styles.modernDetailValue,
                                                { color: getHealthColor(batteryData.health) }
                                            ]}>
                                                {batteryData.health}
                                            </Text>
                                        </View>
                                    )}

                                    {batteryData.estimatedTimeRemaining && (
                                        <View style={styles.modernDetailCard}>
                                            <View style={styles.detailIconContainer}>
                                                <Text style={styles.detailIcon}>⏰</Text>
                                            </View>
                                            <Text style={styles.modernDetailLabel}>Time Remaining</Text>
                                            <Text style={styles.modernDetailValue}>
                                                {batteryData.estimatedTimeRemaining}
                                            </Text>
                                        </View>
                                    )}

                                    {batteryData.chargeCycles > 0 && (
                                        <View style={styles.modernDetailCard}>
                                            <View style={styles.detailIconContainer}>
                                                <Text style={styles.detailIcon}>🔄</Text>
                                            </View>
                                            <Text style={styles.modernDetailLabel}>Charge Cycles</Text>
                                            <Text style={styles.modernDetailValue}>
                                                {batteryData.chargeCycles}
                                            </Text>
                                        </View>
                                    )}
                                </View>
                            </View>
                        )}

                        {/* Prediction Results Card - Main content from cached predictions */}
                        {batteryData.recommendation && (
                            <View style={styles.modernCard}>
                                <View style={styles.cardHeader}>
                                    <View style={styles.cardIconContainer}>
                                        <Text style={styles.cardIcon}>🧠</Text>
                                    </View>
                                    <View style={styles.cardHeaderText}>
                                        <ThemedText type="subtitle" style={styles.modernCardTitle}>
                                            AI Battery Analysis
                                        </ThemedText>
                                        <Text style={styles.cardSubtitle}>
                                            Machine learning powered insights
                                        </Text>
                                    </View>
                                </View>

                                <View style={styles.modernPredictionGrid}>
                                    <View style={styles.modernPredictionItem}>
                                        <View style={styles.predictionIconContainer}>
                                            <Text style={styles.predictionIcon}>🚗</Text>
                                        </View>
                                        <Text style={styles.modernPredictionLabel}>EV Model</Text>
                                        <Text style={styles.modernPredictionValue}>{batteryData.evModel || 'Unknown'}</Text>
                                    </View>

                                    <View style={styles.modernPredictionItem}>
                                        <View style={styles.predictionIconContainer}>
                                            <Text style={styles.predictionIcon}>❤️</Text>
                                        </View>
                                        <Text style={styles.modernPredictionLabel}>Battery Health</Text>
                                        <Text style={[
                                            styles.modernPredictionValue,
                                            { color: getHealthColor(batteryData.health) }
                                        ]}>
                                            {batteryData.health}
                                        </Text>
                                    </View>

                                    {batteryData.chargingDuration && (
                                        <View style={styles.modernPredictionItem}>
                                            <View style={styles.predictionIconContainer}>
                                                <Text style={styles.predictionIcon}>⏱️</Text>
                                            </View>
                                            <Text style={styles.modernPredictionLabel}>Charging Duration</Text>
                                            <Text style={styles.modernPredictionValue}>{batteryData.chargingDuration} min</Text>
                                        </View>
                                    )}

                                    {batteryData.chargingDurationClass && (
                                        <View style={styles.modernPredictionItem}>
                                            <View style={styles.predictionIconContainer}>
                                                <Text style={styles.predictionIcon}>⚡</Text>
                                            </View>
                                            <Text style={styles.modernPredictionLabel}>Charging Class</Text>
                                            <Text style={[
                                                styles.modernPredictionValue,
                                                {
                                                    color: batteryData.chargingDurationClass === 'Fast' ? '#FF9800' :
                                                        batteryData.chargingDurationClass === 'Slow' ? '#F44336' : '#4CAF50'
                                                }
                                            ]}>
                                                {batteryData.chargingDurationClass}
                                            </Text>
                                        </View>
                                    )}
                                </View>

                                <View style={styles.modernAiRecommendationContainer}>
                                    <View style={styles.aiIconContainer}>
                                        <Text style={styles.aiIcon}>🤖</Text>
                                    </View>
                                    <View style={styles.aiRecommendationContent}>
                                        <Text style={styles.modernAiRecommendationLabel}>AI Recommendation</Text>
                                        <Text style={styles.modernAiRecommendationText}>{batteryData.recommendation}</Text>
                                    </View>
                                </View>

                                <View style={styles.predictionFooter}>
                                    <Text style={styles.predictionNote}>
                                        📊 Based on ML prediction model • Last updated: {batteryData.lastUpdated ? new Date(batteryData.lastUpdated).toLocaleString() : 'Unknown'}
                                    </Text>
                                </View>
                            </View>
                        )}

                        {/* Enhanced Charging Time Prediction Card */}
                        {batteryData.enhancedPrediction && (
                            <View style={styles.modernCard}>
                                <View style={styles.cardHeader}>
                                    <View style={styles.cardIconContainer}>
                                        <Text style={styles.cardIcon}>⚡</Text>
                                    </View>
                                    <View style={styles.cardHeaderText}>
                                        <ThemedText type="subtitle" style={styles.modernCardTitle}>
                                            Smart Charging Timeline
                                        </ThemedText>
                                        <Text style={styles.cardSubtitle}>
                                            AI-powered charging time predictions
                                        </Text>
                                    </View>
                                </View>

                                {/* Current SOC and Total Time to 100% */}
                                <View style={styles.modernChargingOverview}>
                                    <View style={styles.modernSocContainer}>
                                        <View style={styles.socIconContainer}>
                                            <Text style={styles.socIcon}>🔋</Text>
                                        </View>
                                        <Text style={styles.modernSocLabel}>Current SOC</Text>
                                        <Text style={styles.modernSocValue}>{batteryData.enhancedPrediction.current_soc}%</Text>
                                        <View style={styles.modernSocBar}>
                                            <View
                                                style={[
                                                    styles.modernSocFill,
                                                    { width: `${batteryData.enhancedPrediction.current_soc}%` }
                                                ]}
                                            />
                                        </View>
                                    </View>

                                    <View style={styles.modernTotalTimeContainer}>
                                        <View style={styles.timeIconContainer}>
                                            <Text style={styles.timeIcon}>⏰</Text>
                                        </View>
                                        <Text style={styles.modernTotalTimeLabel}>Time to 100%</Text>
                                        <Text style={styles.modernTotalTimeValue}>
                                            {batteryData.enhancedPrediction.charging_time_to_100_percent} min
                                        </Text>
                                        <Text style={styles.modernTotalTimeHours}>
                                            ({(batteryData.enhancedPrediction.charging_time_to_100_percent / 60).toFixed(1)} hours)
                                        </Text>
                                    </View>
                                </View>

                                {/* Charging Progress Stages - Show calculated values */}
                                <View style={styles.modernChargingStages}>
                                    <Text style={styles.modernStagesTitle}>
                                        {batteryData.enhancedPrediction.estimated_charging_time ? 'Charging Progress:' : 'Charging Progress (Estimated):'}
                                    </Text>
                                    <View style={styles.modernStageGrid}>
                                        <View style={styles.modernStageItem}>
                                            <View style={styles.stageIconContainer}>
                                                <Text style={styles.stageIcon}>🎯</Text>
                                            </View>
                                            <Text style={styles.modernStageLabel}>To 80%</Text>
                                            <Text style={styles.modernStageTime}>
                                                {batteryData.enhancedPrediction.estimated_charging_time?.to_80_percent || 0} min
                                            </Text>
                                            <View style={styles.modernStageProgress}>
                                                <View style={[styles.modernStageProgressFill, { width: '80%' }]} />
                                            </View>
                                        </View>

                                        <View style={styles.modernStageItem}>
                                            <View style={styles.stageIconContainer}>
                                                <Text style={styles.stageIcon}>🎯</Text>
                                            </View>
                                            <Text style={styles.modernStageLabel}>To 90%</Text>
                                            <Text style={styles.modernStageTime}>
                                                {batteryData.enhancedPrediction.estimated_charging_time?.to_90_percent || 0} min
                                            </Text>
                                            <View style={styles.modernStageProgress}>
                                                <View style={[styles.modernStageProgressFill, { width: '90%' }]} />
                                            </View>
                                        </View>

                                        <View style={styles.modernStageItem}>
                                            <View style={styles.stageIconContainer}>
                                                <Text style={styles.stageIcon}>🎯</Text>
                                            </View>
                                            <Text style={styles.modernStageLabel}>To 100%</Text>
                                            <Text style={styles.modernStageTime}>
                                                {batteryData.enhancedPrediction.estimated_charging_time?.to_100_percent || 0} min
                                            </Text>
                                            <View style={styles.modernStageProgress}>
                                                <View style={[styles.modernStageProgressFill, { width: '100%' }]} />
                                            </View>
                                        </View>
                                    </View>
                                </View>

                                {/* Charging Efficiency - Only show if available */}
                                {batteryData.enhancedPrediction.charging_efficiency && (
                                    <View style={styles.modernEfficiencyContainer}>
                                        <Text style={styles.modernEfficiencyTitle}>Charging Efficiency:</Text>
                                        <View style={styles.modernEfficiencyGrid}>
                                            <View style={styles.modernEfficiencyItem}>
                                                <View style={styles.efficiencyIconContainer}>
                                                    <Text style={styles.efficiencyIcon}>📈</Text>
                                                </View>
                                                <Text style={styles.modernEfficiencyLabel}>Current Efficiency</Text>
                                                <Text style={styles.modernEfficiencyValue}>
                                                    {batteryData.enhancedPrediction.charging_efficiency.current_efficiency || 0}%
                                                </Text>
                                            </View>

                                            <View style={styles.modernEfficiencyItem}>
                                                <View style={styles.efficiencyIconContainer}>
                                                    <Text style={styles.efficiencyIcon}>⚡</Text>
                                                </View>
                                                <Text style={styles.modernEfficiencyLabel}>Optimal Rate</Text>
                                                <Text style={[
                                                    styles.modernEfficiencyValue,
                                                    {
                                                        color: batteryData.enhancedPrediction.charging_efficiency.optimal_charging_rate === 'Fast' ? '#FF9800' :
                                                            batteryData.enhancedPrediction.charging_efficiency.optimal_charging_rate === 'Slow' ? '#F44336' : '#4CAF50'
                                                    }
                                                ]}>
                                                    {batteryData.enhancedPrediction.charging_efficiency.optimal_charging_rate || 'Normal'}
                                                </Text>
                                            </View>

                                            <View style={styles.modernEfficiencyItem}>
                                                <View style={styles.efficiencyIconContainer}>
                                                    <Text style={styles.efficiencyIcon}>🔄</Text>
                                                </View>
                                                <Text style={styles.modernEfficiencyLabel}>Battery Life Impact</Text>
                                                <Text style={[
                                                    styles.modernEfficiencyValue,
                                                    {
                                                        color: batteryData.enhancedPrediction.charging_efficiency.battery_life_impact === 'Minimal' ? '#4CAF50' :
                                                            batteryData.enhancedPrediction.charging_efficiency.battery_life_impact === 'Moderate' ? '#FF9800' : '#F44336'
                                                    }
                                                ]}>
                                                    {batteryData.enhancedPrediction.charging_efficiency.battery_life_impact || 'Minimal'}
                                                </Text>
                                            </View>
                                        </View>
                                    </View>
                                )}

                                {/* Note about partial data */}
                                {(!batteryData.enhancedPrediction.estimated_charging_time || !batteryData.enhancedPrediction.charging_efficiency) && (
                                    <View style={styles.modernPartialDataNote}>
                                        <Text style={styles.modernPartialDataText}>
                                            ℹ️ Some enhanced data calculated from available information. Results are estimates.
                                        </Text>
                                    </View>
                                )}
                            </View>
                        )}

                        {/* General Recommendations - Only show if we have recommendations */}
                        {recommendations.length > 0 && (
                            <View style={styles.modernCard}>
                                <View style={styles.cardHeader}>
                                    <View style={styles.cardIconContainer}>
                                        <Text style={styles.cardIcon}>💡</Text>
                                    </View>
                                    <ThemedText type="subtitle" style={styles.modernCardTitle}>
                                        Smart Recommendations
                                    </ThemedText>
                                </View>

                                <View style={styles.modernRecommendationsList}>
                                    {recommendations.map((recommendation, index) => (
                                        <View key={index} style={styles.modernRecommendation}>
                                            <View style={styles.recommendationIconContainer}>
                                                <Text style={styles.recommendationIcon}>✨</Text>
                                            </View>
                                            <Text style={styles.modernRecommendationText}>{recommendation}</Text>
                                        </View>
                                    ))}
                                </View>
                            </View>
                        )}
                    </View>
                ) : !loading && (
                    <View style={styles.placeholderContainer}>
                        <Text style={styles.placeholderText}>
                            📊 No battery prediction data available
                        </Text>
                        <Text style={styles.placeholderSubtext}>
                            Register your electric vehicle and get a battery health prediction to view monitoring data here.
                        </Text>
                        <TouchableOpacity
                            style={styles.registerButton}
                            onPress={() => router.push('/register')}
                        >
                            <Text style={styles.registerButtonText}>Register Vehicle</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* Enhanced Charging Time Prediction Form Modal */}
                <Modal
                    visible={showEnhancedForm}
                    animationType="slide"
                    transparent={true}
                    onRequestClose={() => setShowEnhancedForm(false)}
                >
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalContent}>
                            <ScrollView showsVerticalScrollIndicator={false}>
                                <ThemedText type="subtitle" style={styles.modalTitle}>
                                    Enhanced Charging Time Prediction
                                </ThemedText>

                                <Text style={styles.modalSubtitle}>
                                    Provide detailed battery parameters for accurate charging time prediction
                                </Text>

                                {/* Form Fields */}
                                <View style={styles.formSection}>
                                    <Text style={styles.formSectionTitle}>Basic Information</Text>

                                    <View style={styles.inputGroup}>
                                        <Text style={styles.inputLabel}>EV Model *</Text>
                                        <TextInput
                                            style={styles.textInput}
                                            value={enhancedFormData["EV Model"]}
                                            onChangeText={(text) => setEnhancedFormData(prev => ({ ...prev, "EV Model": text }))}
                                            placeholder="e.g., Model B"
                                            placeholderTextColor="rgba(255, 255, 255, 0.5)"
                                        />
                                    </View>

                                    <View style={styles.inputGroup}>
                                        <Text style={styles.inputLabel}>Charging Duration (min) *</Text>
                                        <TextInput
                                            style={styles.textInput}
                                            value={enhancedFormData["Charging Duration (min)"].toString()}
                                            onChangeText={(text) => setEnhancedFormData(prev => ({ ...prev, "Charging Duration (min)": parseInt(text) || 0 }))}
                                            placeholder="100"
                                            placeholderTextColor="rgba(255, 255, 255, 0.5)"
                                            keyboardType="numeric"
                                        />
                                    </View>

                                    <View style={styles.inputGroup}>
                                        <Text style={styles.inputLabel}>Charging Mode</Text>
                                        <View style={styles.pickerContainer}>
                                            {(["Fast", "Normal", "Slow"] as const).map((mode) => (
                                                <TouchableOpacity
                                                    key={mode}
                                                    style={[
                                                        styles.pickerOption,
                                                        enhancedFormData["Charging Mode"] === mode && styles.pickerOptionSelected
                                                    ]}
                                                    onPress={() => setEnhancedFormData(prev => ({ ...prev, "Charging Mode": mode }))}
                                                >
                                                    <Text style={[
                                                        styles.pickerOptionText,
                                                        enhancedFormData["Charging Mode"] === mode && styles.pickerOptionTextSelected
                                                    ]}>
                                                        {mode}
                                                    </Text>
                                                </TouchableOpacity>
                                            ))}
                                        </View>
                                    </View>

                                    <View style={styles.inputGroup}>
                                        <Text style={styles.inputLabel}>Battery Type</Text>
                                        <View style={styles.pickerContainer}>
                                            {(["Li-ion", "NiMH", "Lead-acid", "Other"] as const).map((type) => (
                                                <TouchableOpacity
                                                    key={type}
                                                    style={[
                                                        styles.pickerOption,
                                                        enhancedFormData["Battery Type"] === type && styles.pickerOptionSelected
                                                    ]}
                                                    onPress={() => setEnhancedFormData(prev => ({ ...prev, "Battery Type": type }))}
                                                >
                                                    <Text style={[
                                                        styles.pickerOptionText,
                                                        enhancedFormData["Battery Type"] === type && styles.pickerOptionTextSelected
                                                    ]}>
                                                        {type}
                                                    </Text>
                                                </TouchableOpacity>
                                            ))}
                                        </View>
                                    </View>
                                </View>

                                <View style={styles.formSection}>
                                    <Text style={styles.formSectionTitle}>Battery State</Text>

                                    <View style={styles.inputRow}>
                                        <View style={[styles.inputGroup, styles.halfWidth]}>
                                            <Text style={styles.inputLabel}>SOC (%)</Text>
                                            <TextInput
                                                style={styles.textInput}
                                                value={enhancedFormData["SOC (%)"].toString()}
                                                onChangeText={(text) => setEnhancedFormData(prev => ({ ...prev, "SOC (%)": parseFloat(text) || 0 }))}
                                                placeholder="14.0"
                                                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                                                keyboardType="numeric"
                                            />
                                        </View>

                                        <View style={[styles.inputGroup, styles.halfWidth]}>
                                            <Text style={styles.inputLabel}>Battery Temp (°C)</Text>
                                            <TextInput
                                                style={styles.textInput}
                                                value={enhancedFormData["Battery Temp (°C)"].toString()}
                                                onChangeText={(text) => setEnhancedFormData(prev => ({ ...prev, "Battery Temp (°C)": parseFloat(text) || 0 }))}
                                                placeholder="28.0"
                                                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                                                keyboardType="numeric"
                                            />
                                        </View>
                                    </View>

                                    <View style={styles.inputRow}>
                                        <View style={[styles.inputGroup, styles.halfWidth]}>
                                            <Text style={styles.inputLabel}>Ambient Temp (°C)</Text>
                                            <TextInput
                                                style={styles.textInput}
                                                value={enhancedFormData["Ambient Temp (°C)"].toString()}
                                                onChangeText={(text) => setEnhancedFormData(prev => ({ ...prev, "Ambient Temp (°C)": parseFloat(text) || 0 }))}
                                                placeholder="22.0"
                                                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                                                keyboardType="numeric"
                                            />
                                        </View>

                                        <View style={[styles.inputGroup, styles.halfWidth]}>
                                            <Text style={styles.inputLabel}>Degradation Rate (%)</Text>
                                            <TextInput
                                                style={styles.textInput}
                                                value={enhancedFormData["Degradation Rate (%)"].toString()}
                                                onChangeText={(text) => setEnhancedFormData(prev => ({ ...prev, "Degradation Rate (%)": parseFloat(text) || 0 }))}
                                                placeholder="8.0"
                                                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                                                keyboardType="numeric"
                                            />
                                        </View>
                                    </View>
                                </View>

                                <View style={styles.formSection}>
                                    <Text style={styles.formSectionTitle}>Performance Metrics</Text>

                                    <View style={styles.inputRow}>
                                        <View style={[styles.inputGroup, styles.halfWidth]}>
                                            <Text style={styles.inputLabel}>Efficiency (%)</Text>
                                            <TextInput
                                                style={styles.textInput}
                                                value={enhancedFormData["Efficiency (%)"].toString()}
                                                onChangeText={(text) => setEnhancedFormData(prev => ({ ...prev, "Efficiency (%)": parseFloat(text) || 0 }))}
                                                placeholder="98.5"
                                                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                                                keyboardType="numeric"
                                            />
                                        </View>

                                        <View style={[styles.inputGroup, styles.halfWidth]}>
                                            <Text style={styles.inputLabel}>Voltage (V)</Text>
                                            <TextInput
                                                style={styles.textInput}
                                                value={enhancedFormData["Voltage (V)"].toString()}
                                                onChangeText={(text) => setEnhancedFormData(prev => ({ ...prev, "Voltage (V)": parseFloat(text) || 0 }))}
                                                placeholder="400.0"
                                                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                                                keyboardType="numeric"
                                            />
                                        </View>
                                    </View>

                                    <View style={styles.inputRow}>
                                        <View style={[styles.inputGroup, styles.halfWidth]}>
                                            <Text style={styles.inputLabel}>Current (A)</Text>
                                            <TextInput
                                                style={styles.textInput}
                                                value={enhancedFormData["Current (A)"].toString()}
                                                onChangeText={(text) => setEnhancedFormData(prev => ({ ...prev, "Current (A)": parseFloat(text) || 0 }))}
                                                placeholder="50.0"
                                                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                                                keyboardType="numeric"
                                            />
                                        </View>

                                        <View style={[styles.inputGroup, styles.halfWidth]}>
                                            <Text style={styles.inputLabel}>Charging Cycles</Text>
                                            <TextInput
                                                style={styles.textInput}
                                                value={enhancedFormData["Charging Cycles"].toString()}
                                                onChangeText={(text) => setEnhancedFormData(prev => ({ ...prev, "Charging Cycles": parseInt(text) || 0 }))}
                                                placeholder="250"
                                                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                                                keyboardType="numeric"
                                            />
                                        </View>
                                    </View>
                                </View>

                                {/* Action Buttons */}
                                <View style={styles.modalActions}>
                                    <TouchableOpacity
                                        style={styles.cancelButton}
                                        onPress={() => setShowEnhancedForm(false)}
                                    >
                                        <Text style={styles.cancelButtonText}>Cancel</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={styles.submitButton}
                                        onPress={submitEnhancedPrediction}
                                        disabled={enhancedPredictionLoading}
                                    >
                                        <Text style={styles.submitButtonText}>
                                            {enhancedPredictionLoading ? 'Predicting...' : 'Get Prediction'}
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            </ScrollView>
                        </View>
                    </View>
                </Modal>
            </ScrollView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollView: {
        flex: 1,
        paddingHorizontal: PADDING.SCREEN,
    },
    scrollContent: {
        flexGrow: 1,
        paddingBottom: SPACING.L,
    },
    title: {
        fontSize: FONT_SIZES.LARGE_TITLE,
        fontWeight: 'bold',
        marginBottom: SPACING.S,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: FONT_SIZES.L,
        opacity: 0.7,
        textAlign: 'center',
        marginBottom: SPACING.L,
        paddingHorizontal: PADDING.SCREEN,
    },
    refreshButton: {
        backgroundColor: '#007AFF',
        paddingHorizontal: SPACING.L,
        paddingVertical: SPACING.M,
        borderRadius: BORDER_RADIUS.M,
        marginBottom: SPACING.L,
        alignSelf: 'center',
        minWidth: isSmallScreen ? 180 : 200,
    },
    refreshButtonText: {
        color: 'white',
        fontSize: FONT_SIZES.L,
        fontWeight: '600',
        textAlign: 'center',
    },
    enhancedPredictionButton: {
        backgroundColor: '#FF9800',
        paddingHorizontal: SPACING.L,
        paddingVertical: SPACING.M,
        borderRadius: BORDER_RADIUS.M,
        marginBottom: SPACING.L,
        alignSelf: 'center',
        minWidth: isSmallScreen ? 200 : 220,
    },
    enhancedPredictionButtonText: {
        color: 'white',
        fontSize: FONT_SIZES.L,
        fontWeight: '600',
        textAlign: 'center',
    },
    errorContainer: {
        backgroundColor: 'rgba(244, 67, 54, 0.1)',
        borderColor: '#F44336',
        borderWidth: 1,
        borderRadius: BORDER_RADIUS.M,
        padding: PADDING.CARD,
        marginBottom: SPACING.L,
        flexDirection: isSmallScreen ? 'column' : 'row',
        alignItems: isSmallScreen ? 'stretch' : 'center',
        justifyContent: 'space-between',
    },
    errorText: {
        color: '#F44336',
        fontSize: FONT_SIZES.M,
        flex: isSmallScreen ? undefined : 1,
        marginBottom: isSmallScreen ? SPACING.S : 0,
    },
    errorButton: {
        marginLeft: isSmallScreen ? 0 : SPACING.M,
        paddingHorizontal: SPACING.M,
        paddingVertical: SPACING.XS,
        backgroundColor: '#F44336',
        borderRadius: BORDER_RADIUS.S,
        alignSelf: isSmallScreen ? 'center' : 'auto',
    },
    errorButtonText: {
        color: 'white',
        fontSize: FONT_SIZES.S,
        fontWeight: '600',
    },
    dataContainer: {
        gap: SPACING.L,
    },
    modernCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: BORDER_RADIUS.L,
        padding: PADDING.CARD,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.2)',
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: SPACING.M,
    },
    cardIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: SPACING.M,
    },
    cardIcon: {
        fontSize: FONT_SIZES.XL,
    },
    cardHeaderText: {
        flex: 1,
    },
    modernCardTitle: {
        fontSize: FONT_SIZES.XL,
        fontWeight: '600',
        marginBottom: SPACING.XS,
    },
    cardSubtitle: {
        fontSize: FONT_SIZES.M,
        opacity: 0.7,
    },
    levelContainer: {
        alignItems: 'center',
        marginBottom: SPACING.M,
    },
    levelText: {
        fontSize: isSmallScreen ? 36 : isMediumScreen ? 42 : 48,
        fontWeight: 'bold',
        marginBottom: SPACING.S,
    },
    modernLevelBar: {
        width: '100%',
        height: isSmallScreen ? 6 : 8,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        borderRadius: BORDER_RADIUS.S,
        overflow: 'hidden',
    },
    modernLevelFill: {
        height: '100%',
        borderRadius: BORDER_RADIUS.S,
    },
    chargingStatus: {
        fontSize: FONT_SIZES.L,
        textAlign: 'center',
        opacity: 0.8,
    },
    detailsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: SPACING.M,
        justifyContent: 'space-between',
    },
    modernDetailsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: SPACING.M,
        justifyContent: 'space-between',
    },
    modernDetailCard: {
        width: isSmallScreen ? '48%' : '47%',
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: BORDER_RADIUS.M,
        padding: PADDING.CARD,
        alignItems: 'center',
        minHeight: isSmallScreen ? 60 : 70,
        justifyContent: 'center',
    },
    detailIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: SPACING.XS,
    },
    detailIcon: {
        fontSize: FONT_SIZES.XL,
    },
    modernDetailLabel: {
        fontSize: FONT_SIZES.S,
        opacity: 0.7,
        marginBottom: SPACING.XS,
        textAlign: 'center',
    },
    modernDetailValue: {
        fontSize: FONT_SIZES.L,
        fontWeight: '600',
        color: '#007AFF',
        textAlign: 'center',
    },
    recommendationsList: {
        gap: SPACING.S,
    },
    modernRecommendationsList: {
        gap: SPACING.S,
    },
    recommendation: {
        fontSize: FONT_SIZES.M,
        padding: SPACING.S,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: BORDER_RADIUS.S,
        borderLeftWidth: 3,
        borderLeftColor: '#007AFF',
        lineHeight: FONT_SIZES.M * 1.4,
    },
    modernRecommendation: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: SPACING.S,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: BORDER_RADIUS.S,
        borderLeftWidth: 3,
        borderLeftColor: '#007AFF',
        lineHeight: FONT_SIZES.M * 1.4,
    },
    recommendationIconContainer: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: SPACING.S,
    },
    recommendationIcon: {
        fontSize: FONT_SIZES.L,
    },
    modernRecommendationText: {
        fontSize: FONT_SIZES.M,
        lineHeight: FONT_SIZES.M * 1.4,
    },
    placeholderContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: SPACING.XL,
        paddingHorizontal: PADDING.SCREEN,
        minHeight: 300,
    },
    placeholderText: {
        fontSize: FONT_SIZES.XL,
        fontWeight: '600',
        marginBottom: SPACING.S,
        opacity: 0.7,
        textAlign: 'center',
    },
    placeholderSubtext: {
        fontSize: FONT_SIZES.M,
        opacity: 0.5,
        textAlign: 'center',
        paddingHorizontal: PADDING.SCREEN,
        lineHeight: FONT_SIZES.M * 1.4,
    },
    predictionGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: SPACING.M,
        justifyContent: 'space-between',
        marginBottom: SPACING.L,
    },
    modernPredictionGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: SPACING.M,
        justifyContent: 'space-between',
        marginBottom: SPACING.L,
    },
    predictionItem: {
        width: isSmallScreen ? '48%' : '47%',
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: BORDER_RADIUS.M,
        padding: PADDING.CARD,
        alignItems: 'center',
        minHeight: isSmallScreen ? 60 : 70,
        justifyContent: 'center',
    },
    modernPredictionItem: {
        width: isSmallScreen ? '48%' : '47%',
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: BORDER_RADIUS.M,
        padding: PADDING.CARD,
        alignItems: 'center',
        minHeight: isSmallScreen ? 60 : 70,
        justifyContent: 'center',
    },
    predictionIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: SPACING.XS,
    },
    predictionIcon: {
        fontSize: FONT_SIZES.XL,
    },
    predictionLabel: {
        fontSize: FONT_SIZES.S,
        opacity: 0.7,
        marginBottom: SPACING.XS,
        textAlign: 'center',
    },
    predictionValue: {
        fontSize: FONT_SIZES.L,
        fontWeight: '600',
        color: '#007AFF',
        textAlign: 'center',
    },
    modernPredictionLabel: {
        fontSize: FONT_SIZES.S,
        opacity: 0.7,
        marginBottom: SPACING.XS,
        textAlign: 'center',
    },
    modernPredictionValue: {
        fontSize: FONT_SIZES.L,
        fontWeight: '600',
        color: '#007AFF',
        textAlign: 'center',
    },
    aiRecommendationContainer: {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: BORDER_RADIUS.M,
        padding: PADDING.CARD,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.2)',
        marginBottom: SPACING.L,
    },
    modernAiRecommendationContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: SPACING.L,
    },
    aiIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: SPACING.M,
    },
    aiIcon: {
        fontSize: FONT_SIZES.XL,
    },
    aiRecommendationContent: {
        flex: 1,
    },
    modernAiRecommendationLabel: {
        fontSize: FONT_SIZES.M,
        fontWeight: '600',
        marginBottom: SPACING.XS,
        textAlign: 'center',
    },
    aiRecommendationText: {
        fontSize: FONT_SIZES.L,
        textAlign: 'center',
        lineHeight: FONT_SIZES.L * 1.4,
    },
    modernAiRecommendationText: {
        fontSize: FONT_SIZES.L,
        textAlign: 'center',
        lineHeight: FONT_SIZES.L * 1.4,
    },
    predictionNote: {
        fontSize: FONT_SIZES.S,
        opacity: 0.6,
        textAlign: 'center',
        marginTop: SPACING.S,
    },
    predictionFooter: {
        marginTop: SPACING.S,
    },
    registerButton: {
        backgroundColor: '#4CAF50',
        paddingHorizontal: SPACING.L,
        paddingVertical: SPACING.M,
        borderRadius: BORDER_RADIUS.M,
        marginTop: SPACING.L,
        alignSelf: 'center',
        minWidth: isSmallScreen ? 200 : 220,
    },
    registerButtonText: {
        color: 'white',
        fontSize: FONT_SIZES.L,
        fontWeight: '600',
        textAlign: 'center',
    },
    chargingOverview: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginBottom: SPACING.L,
    },
    modernChargingOverview: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginBottom: SPACING.L,
    },
    socContainer: {
        alignItems: 'center',
        width: '45%',
    },
    modernSocContainer: {
        alignItems: 'center',
        width: '45%',
    },
    socIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: SPACING.XS,
    },
    socIcon: {
        fontSize: FONT_SIZES.XL,
    },
    socLabel: {
        fontSize: FONT_SIZES.S,
        opacity: 0.7,
        marginBottom: SPACING.XS,
        textAlign: 'center',
    },
    modernSocLabel: {
        fontSize: FONT_SIZES.S,
        opacity: 0.7,
        marginBottom: SPACING.XS,
        textAlign: 'center',
    },
    socValue: {
        fontSize: FONT_SIZES.XL,
        fontWeight: 'bold',
        marginBottom: SPACING.XS,
    },
    modernSocValue: {
        fontSize: FONT_SIZES.XL,
        fontWeight: 'bold',
        marginBottom: SPACING.XS,
    },
    socBar: {
        width: '100%',
        height: isSmallScreen ? 6 : 8,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        borderRadius: BORDER_RADIUS.S,
        overflow: 'hidden',
    },
    modernSocBar: {
        width: '100%',
        height: isSmallScreen ? 6 : 8,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        borderRadius: BORDER_RADIUS.S,
        overflow: 'hidden',
    },
    socFill: {
        height: '100%',
        borderRadius: BORDER_RADIUS.S,
        backgroundColor: '#4CAF50',
    },
    modernSocFill: {
        height: '100%',
        borderRadius: BORDER_RADIUS.S,
        backgroundColor: '#4CAF50',
    },
    totalTimeContainer: {
        alignItems: 'center',
        width: '45%',
    },
    modernTotalTimeContainer: {
        alignItems: 'center',
        width: '45%',
    },
    totalTimeLabel: {
        fontSize: FONT_SIZES.S,
        opacity: 0.7,
        marginBottom: SPACING.XS,
        textAlign: 'center',
    },
    modernTotalTimeLabel: {
        fontSize: FONT_SIZES.S,
        opacity: 0.7,
        marginBottom: SPACING.XS,
        textAlign: 'center',
    },
    totalTimeValue: {
        fontSize: FONT_SIZES.XL,
        fontWeight: 'bold',
        marginBottom: SPACING.XS,
    },
    modernTotalTimeValue: {
        fontSize: FONT_SIZES.XL,
        fontWeight: 'bold',
        marginBottom: SPACING.XS,
    },
    totalTimeHours: {
        fontSize: FONT_SIZES.S,
        opacity: 0.7,
    },
    modernTotalTimeHours: {
        fontSize: FONT_SIZES.S,
        opacity: 0.7,
    },
    chargingStages: {
        marginBottom: SPACING.L,
    },
    modernChargingStages: {
        marginBottom: SPACING.L,
    },
    stagesTitle: {
        fontSize: FONT_SIZES.M,
        fontWeight: '600',
        marginBottom: SPACING.S,
        textAlign: 'center',
    },
    modernStagesTitle: {
        fontSize: FONT_SIZES.M,
        fontWeight: '600',
        marginBottom: SPACING.S,
        textAlign: 'center',
    },
    stageGrid: {
        flexDirection: 'row',
        justifyContent: 'space-around',
    },
    modernStageGrid: {
        flexDirection: 'row',
        justifyContent: 'space-around',
    },
    stageItem: {
        alignItems: 'center',
        width: '30%',
    },
    modernStageItem: {
        alignItems: 'center',
        width: '30%',
    },
    stageLabel: {
        fontSize: FONT_SIZES.S,
        opacity: 0.7,
        marginBottom: SPACING.XS,
        textAlign: 'center',
    },
    modernStageLabel: {
        fontSize: FONT_SIZES.S,
        opacity: 0.7,
        marginBottom: SPACING.XS,
        textAlign: 'center',
    },
    stageTime: {
        fontSize: FONT_SIZES.L,
        fontWeight: '600',
        marginBottom: SPACING.XS,
    },
    modernStageTime: {
        fontSize: FONT_SIZES.L,
        fontWeight: '600',
        marginBottom: SPACING.XS,
    },
    stageProgress: {
        width: '100%',
        height: isSmallScreen ? 6 : 8,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        borderRadius: BORDER_RADIUS.S,
        overflow: 'hidden',
    },
    modernStageProgress: {
        width: '100%',
        height: isSmallScreen ? 6 : 8,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        borderRadius: BORDER_RADIUS.S,
        overflow: 'hidden',
    },
    stageProgressFill: {
        height: '100%',
        borderRadius: BORDER_RADIUS.S,
        backgroundColor: '#007AFF',
    },
    modernStageProgressFill: {
        height: '100%',
        borderRadius: BORDER_RADIUS.S,
        backgroundColor: '#007AFF',
    },
    efficiencyContainer: {
        marginBottom: SPACING.L,
    },
    modernEfficiencyContainer: {
        marginBottom: SPACING.L,
    },
    efficiencyTitle: {
        fontSize: FONT_SIZES.M,
        fontWeight: '600',
        marginBottom: SPACING.S,
        textAlign: 'center',
    },
    modernEfficiencyTitle: {
        fontSize: FONT_SIZES.M,
        fontWeight: '600',
        marginBottom: SPACING.S,
        textAlign: 'center',
    },
    efficiencyGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: SPACING.M,
        justifyContent: 'space-around',
    },
    modernEfficiencyGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: SPACING.M,
        justifyContent: 'space-around',
    },
    efficiencyItem: {
        alignItems: 'center',
        width: '30%',
    },
    modernEfficiencyItem: {
        alignItems: 'center',
        width: '30%',
    },
    efficiencyLabel: {
        fontSize: FONT_SIZES.S,
        opacity: 0.7,
        marginBottom: SPACING.XS,
        textAlign: 'center',
    },
    modernEfficiencyLabel: {
        fontSize: FONT_SIZES.S,
        opacity: 0.7,
        marginBottom: SPACING.XS,
        textAlign: 'center',
    },
    efficiencyValue: {
        fontSize: FONT_SIZES.L,
        fontWeight: '600',
        color: '#007AFF',
        textAlign: 'center',
    },
    modernEfficiencyValue: {
        fontSize: FONT_SIZES.L,
        fontWeight: '600',
        color: '#007AFF',
        textAlign: 'center',
    },
    partialDataNote: {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: BORDER_RADIUS.M,
        padding: PADDING.CARD,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.2)',
        marginTop: SPACING.L,
        alignSelf: 'center',
    },
    modernPartialDataNote: {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: BORDER_RADIUS.M,
        padding: PADDING.CARD,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.2)',
        marginTop: SPACING.L,
        alignSelf: 'center',
    },
    partialDataText: {
        fontSize: FONT_SIZES.S,
        opacity: 0.7,
        textAlign: 'center',
        lineHeight: FONT_SIZES.S * 1.4,
    },
    modernPartialDataText: {
        fontSize: FONT_SIZES.S,
        opacity: 0.7,
        textAlign: 'center',
        lineHeight: FONT_SIZES.S * 1.4,
    },

    // Modal Form Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        backgroundColor: 'rgba(30, 30, 30, 0.95)',
        borderRadius: BORDER_RADIUS.L,
        width: isSmallScreen ? '90%' : '80%',
        maxHeight: '80%',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.2)',
    },
    modalTitle: {
        fontSize: FONT_SIZES.XL,
        fontWeight: '600',
        marginBottom: SPACING.S,
        textAlign: 'center',
    },
    modalSubtitle: {
        fontSize: FONT_SIZES.M,
        opacity: 0.7,
        textAlign: 'center',
        marginBottom: SPACING.L,
        paddingHorizontal: PADDING.CARD,
    },
    formSection: {
        marginBottom: SPACING.L,
        paddingHorizontal: PADDING.CARD,
    },
    formSectionTitle: {
        fontSize: FONT_SIZES.L,
        fontWeight: '600',
        marginBottom: SPACING.M,
        color: '#007AFF',
    },
    inputGroup: {
        marginBottom: SPACING.M,
    },
    inputRow: {
        flexDirection: 'row',
        gap: SPACING.M,
    },
    halfWidth: {
        flex: 1,
    },
    inputLabel: {
        fontSize: FONT_SIZES.M,
        marginBottom: SPACING.XS,
        opacity: 0.8,
    },
    textInput: {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: BORDER_RADIUS.M,
        padding: SPACING.M,
        fontSize: FONT_SIZES.M,
        color: 'white',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.2)',
    },
    pickerContainer: {
        flexDirection: 'row',
        gap: SPACING.S,
    },
    pickerOption: {
        flex: 1,
        padding: SPACING.S,
        borderRadius: BORDER_RADIUS.M,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.2)',
        alignItems: 'center',
    },
    pickerOptionSelected: {
        backgroundColor: '#007AFF',
        borderColor: '#007AFF',
    },
    pickerOptionText: {
        fontSize: FONT_SIZES.S,
        color: 'white',
    },
    pickerOptionTextSelected: {
        fontWeight: '600',
    },
    modalActions: {
        flexDirection: 'row',
        gap: SPACING.M,
        paddingHorizontal: PADDING.CARD,
        paddingBottom: PADDING.CARD,
        justifyContent: 'space-between',
    },
    cancelButton: {
        flex: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        paddingVertical: SPACING.M,
        borderRadius: BORDER_RADIUS.M,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.2)',
    },
    cancelButtonText: {
        color: 'white',
        fontSize: FONT_SIZES.M,
        fontWeight: '600',
    },
    submitButton: {
        flex: 1,
        backgroundColor: '#007AFF',
        paddingVertical: SPACING.M,
        borderRadius: BORDER_RADIUS.M,
        alignItems: 'center',
    },
    submitButtonText: {
        color: 'white',
        fontSize: FONT_SIZES.M,
        fontWeight: '600',
    },
    efficiencyIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: SPACING.XS,
    },
    efficiencyIcon: {
        fontSize: FONT_SIZES.XL,
    },
    stageIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: SPACING.XS,
    },
    stageIcon: {
        fontSize: FONT_SIZES.XL,
    },
    timeIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: SPACING.XS,
    },
    timeIcon: {
        fontSize: FONT_SIZES.XL,
    },
});
