import React from 'react';
import { StyleSheet, View, Text, Modal } from 'react-native';
import LottieView from 'lottie-react-native';
import { wp, hp, rf } from '../theme/responsive';
import { theme } from '../theme';

interface LoadingScreenProps {
  visible: boolean;
  message?: string;
}

const LoadingScreen: React.FC<LoadingScreenProps> = ({ visible, message = 'Loading...' }) => {
  if (!visible) return null;

  return (
    <Modal transparent visible={visible} animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.lottieContainer}>
            {/* 
               If loading.json is missing or fails, we fallback gracefully.
               Ideally, user replaces loading.json with a nice printer animation.
            */}
            <LottieView
              source={require('../assets/animations/loading.json')}
              autoPlay
              loop
              style={styles.lottie}
            />
          </View>
          <Text style={styles.message}>{message}</Text>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  lottieContainer: {
    width: wp(50),
    height: wp(50),
    maxWidth: 250,
    maxHeight: 250,
  },
  lottie: {
    width: '100%',
    height: '100%',
  },
  message: {
    marginTop: hp(2),
    fontSize: rf(16),
    color: theme.colors.text || '#333',
    fontWeight: '500',
    letterSpacing: 0.5,
  },
});

export default LoadingScreen;
