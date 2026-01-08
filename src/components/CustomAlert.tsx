import React, { useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TouchableWithoutFeedback,
  Animated,
} from 'react-native';
import { wp, hp, rf, moderateScale } from '../theme/responsive';
import { theme } from '../theme';
import { CheckCircle, AlertCircle, Info } from 'lucide-react-native';


interface AlertButton {
  text: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline';
}

interface CustomAlertProps {
  visible: boolean;
  title: string;
  message: string;
  type?: 'success' | 'error' | 'info';
  onClose?: () => void;
  buttons: AlertButton[];
}

const CustomAlert = ({
  visible,
  title,
  message,
  type = 'success',
  onClose,
  buttons,
}: CustomAlertProps) => {
  const scaleValue = useRef(new Animated.Value(0)).current;
  const opacityValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scaleValue, {
          toValue: 1,
          useNativeDriver: true,
          damping: 15,
        }),
        Animated.timing(opacityValue, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.timing(scaleValue, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
      Animated.timing(opacityValue, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, opacityValue, scaleValue]);

  if (!visible) return null;

  const getIcon = () => {
    switch (type) {
      case 'success':
        return <CheckCircle size={48} color={theme.colors.primary} fill="#FDF4FF" />;
      case 'error':
        return <AlertCircle size={48} color={theme.colors.error} fill="#FEF2F2" />;
      default:
        return <Info size={48} color={theme.colors.primary} fill="#FDF4FF" />;
    }
  };

  return (
    <Modal
      transparent
      animationType="none" // We handle animation manually
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableWithoutFeedback onPress={onClose}>
          <Animated.View style={[styles.backdrop, { opacity: opacityValue }]} />
        </TouchableWithoutFeedback>
        
        <Animated.View 
          style={[
            styles.alertContainer, 
            { 
              transform: [{ scale: scaleValue }],
              opacity: opacityValue
            }
          ]}
        >
          <View style={styles.iconContainer}>
            {getIcon()}
          </View>
          
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          <View style={styles.buttonContainer}>
            {buttons.map((btn, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.button,
                  btn.variant === 'outline' ? styles.btnOutline : styles.btnPrimary,
                  buttons.length > 2 ? styles.buttonFull : styles.buttonFlex,
                ]}
                onPress={btn.onPress}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.btnText,
                    btn.variant === 'outline' ? styles.textOutline : styles.textPrimary,
                  ]}
                >
                  {btn.text}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  alertContainer: {
    backgroundColor: 'white',
    borderRadius: moderateScale(24),
    padding: moderateScale(24),
    width: wp(85),
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 20,
  },
  iconContainer: {
    marginBottom: hp(2.5),
  },
  title: {
    fontSize: rf(22),
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: hp(1.2),
    textAlign: 'center',
  },
  message: {
    fontSize: rf(15),
    color: theme.colors.textLight,
    textAlign: 'center',
    marginBottom: hp(3.5),
    lineHeight: rf(22),
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: moderateScale(12),
    width: '100%',
    justifyContent: 'space-between',
  },
  button: {
    paddingVertical: hp(1.7),
    paddingHorizontal: wp(4),
    borderRadius: moderateScale(16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonFlex: {
    flex: 1,
  },
  buttonFull: {
    width: '100%',
    marginBottom: hp(1),
  },
  btnPrimary: {
    backgroundColor: theme.colors.primary,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  btnOutline: {
    backgroundColor: 'white',
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
  },
  btnText: {
    fontWeight: '700',
    fontSize: rf(15),
  },
  textPrimary: {
    color: 'white',
  },
  textOutline: {
    color: theme.colors.primary,
  },
});

export default CustomAlert;
