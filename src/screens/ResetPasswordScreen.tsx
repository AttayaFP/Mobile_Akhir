import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
} from 'react-native';
import { theme } from '../theme';
import { CustomInput } from '../components/CustomInput';
import { CustomButton } from '../components/CustomButton';
import { API_ENDPOINTS } from '../config/api';
import CustomAlert from '../components/CustomAlert';
import { Printer, ChevronLeft } from 'lucide-react-native';

const ResetPasswordScreen = ({ navigation }: any) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'success' as 'success' | 'error' | 'info',
    buttons: [] as any[],
  });

  const showAlert = (title: string, message: string, type: 'success' | 'error' | 'info' = 'info', buttons?: any[]) => {
    setAlertConfig({
      visible: true,
      title,
      message,
      type,
      buttons: buttons || [{ text: 'OK', onPress: () => setAlertConfig(prev => ({ ...prev, visible: false })) }],
    });
  };

  const handleReset = async () => {
    if (!email || !password || !confirmPassword) {
      showAlert('Error', 'Semua field harus diisi', 'error');
      return;
    }

    if (password.length < 6) {
      showAlert('Error', 'Password minimal 6 karakter', 'error');
      return;
    }

    if (password !== confirmPassword) {
      showAlert('Error', 'Password tidak cocok', 'error');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        email: email,
        password: password,
      };

      console.log('Resetting password for:', email);
      console.log('Payload:', payload);

      const response = await fetch(API_ENDPOINTS.RESET_PASSWORD, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      console.log('Reset Password Response:', result);

      if (response.ok) {
        showAlert('Berhasil', 'Password Anda berhasil direset. Silakan login kembali.', 'success', [
          { text: 'OK', onPress: () => {
            setAlertConfig(prev => ({ ...prev, visible: false }));
            navigation.navigate('Login');
          }}
        ]);
      } else {
        const errorMsg = result.message || 
          (result.errors ? Object.values(result.errors).flat().join('\n') : 'Terjadi kesalahan');
        showAlert('Gagal', errorMsg, 'error');
      }
    } catch (error: any) {
      console.error('Reset Password Error:', error);
      showAlert('Error', `Gagal menghubungkan ke server: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <View style={styles.headerBackground} />
      
      <TouchableOpacity 
        style={styles.backButton}
        onPress={() => navigation?.goBack()}
      >
        <ChevronLeft size={28} color={theme.colors.white} />
      </TouchableOpacity>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.logoContainer}>
            <View style={styles.logoCircle}>
              <Printer size={50} color={theme.colors.primary} />
            </View>
            <Text style={styles.brandName}>DigiPrint</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.welcomeText}>Reset Password</Text>
            <Text style={styles.subtitle}>Masukkan Email dan Password Baru Anda</Text>

            <CustomInput
              label="Email"
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              iconName="Mail"
              keyboardType="email-address"
              style={styles.input}
            />

            <CustomInput
              label="Password Baru"
              placeholder="••••••••"
              value={password}
              onChangeText={setPassword}
              iconName="Lock"
              secureTextEntry
              style={styles.input}
            />

            <CustomInput
              label="Konfirmasi Password"
              placeholder="••••••••"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              iconName="ShieldCheck"
              secureTextEntry
              style={styles.input}
            />

            <CustomButton
              title="Reset Password"
              onPress={handleReset}
              loading={loading}
              style={styles.resetButton}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <CustomAlert 
        {...alertConfig} 
        onClose={() => setAlertConfig(prev => ({ ...prev, visible: false }))} 
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.primary,
  },
  flex: {
    flex: 1,
  },
  headerBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '40%',
    backgroundColor: theme.colors.primary,
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 20,
    zIndex: 10,
    padding: 8,
  },
  scrollContent: {
    paddingTop: 60,
    paddingBottom: 40,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: theme.colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  brandName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: theme.colors.white,
    marginTop: 15,
  },
  card: {
    width: '100%',
    backgroundColor: theme.colors.white,
    borderRadius: 30,
    padding: 30,
    alignItems: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.primary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: theme.colors.textLight,
    marginBottom: 30,
    textAlign: 'center',
  },
  input: {
    marginBottom: 15,
  },
  resetButton: {
    marginTop: 15,
    marginBottom: 10,
  },
});

export default ResetPasswordScreen;
