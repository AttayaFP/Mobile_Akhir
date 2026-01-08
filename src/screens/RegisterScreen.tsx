import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  Image,
} from 'react-native';
import CustomAlert from '../components/CustomAlert';
import { launchImageLibrary } from 'react-native-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../theme';
import { CustomInput } from '../components/CustomInput';
import { CustomButton } from '../components/CustomButton';
import { API_ENDPOINTS } from '../config/api';
import { Printer, ChevronLeft, Camera, User as UserIcon } from 'lucide-react-native';
import LoadingScreen from './LoadingScreen';

const RegisterScreen = ({ navigation }: any) => {
  const [namaLengkap, setNamaLengkap] = useState('');
  const [noTelepon, setNoTelepon] = useState('');
  const [alamat, setAlamat] = useState('');
  const [email, setEmail] = useState('');
  const [kodeMember, setKodeMember] = useState('');
  const [kategoriPelanggan, setKategoriPelanggan] = useState('Regular');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [foto, setFoto] = useState<any>(null);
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

  // Otomatisasi Kategori Pelanggan berdasarkan Kode Member (Sync dengan Backend)
  useEffect(() => {
    const code = kodeMember.trim().toUpperCase();
    if (code.startsWith('M')) {
      setKategoriPelanggan('Member');
    } else if (code.startsWith('V')) {
      setKategoriPelanggan('VIP');
    } else {
      setKategoriPelanggan('Regular');
    }
  }, [kodeMember]);
  
  const pickImage = () => {
    launchImageLibrary({ mediaType: 'photo', quality: 0.5 }, (response) => {
      if (response.didCancel) return;
      if (response.errorCode) {
        showAlert('Error', response.errorMessage || 'Gagal mengambil gambar', 'error');
        return;
      }
      if (response.assets && response.assets.length > 0) {
        setFoto(response.assets[0]);
      }
    });
  };

  const handleRegister = async () => {
    // Validasi Dasar
    if (!namaLengkap || !email || !password || !noTelepon) {
      showAlert('Error', 'Nama, Email, Password, dan No Telepon wajib diisi', 'error');
      return;
    }

    if (password.length < 6) {
      showAlert('Error', 'Password minimal 6 karakter', 'error');
      return;
    }

    if (noTelepon.length > 15) {
      showAlert('Error', 'No Telepon maksimal 15 karakter', 'error');
      return;
    }

    if (password !== confirmPassword) {
      showAlert('Error', 'Password tidak cocok', 'error');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('nama_lengkap', namaLengkap);
      formData.append('email', email);
      formData.append('no_telepon', noTelepon);
      formData.append('alamat', alamat);
      formData.append('kode_member', kodeMember);
      formData.append('kategori_pelanggan', kategoriPelanggan);
      formData.append('password', password);

      if (foto) {
        formData.append('foto', {
          uri: foto.uri,
          type: foto.type,
          name: foto.fileName || `profile_${Date.now()}.jpg`,
        });
      }

      console.log('Registering to:', API_ENDPOINTS.REGISTER);

      const response = await fetch(API_ENDPOINTS.REGISTER, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
        },
        body: formData,
      });

      const result = await response.json();
      console.log('Backend Response:', result);

      if (response.ok) {
        showAlert('Berhasil', 'Registrasi berhasil! Silakan login.', 'success', [
          { text: 'OK', onPress: () => {
            setAlertConfig(prev => ({ ...prev, visible: false }));
            navigation.navigate('Login');
          }}
        ]);
      } else {
        // Handle validation errors from Laravel
        const errorMsg = result.message || 
          (result.errors ? Object.values(result.errors).flat().join('\n') : 'Terjadi kesalahan');
        showAlert('Registrasi Gagal', errorMsg, 'error');
      }
    } catch (error: any) {
      console.error('Registration Fetch Error:', error);
      showAlert('Error', `Tidak dapat terhubung ke server. (${error.message})`, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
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
            <Text style={styles.welcomeText}>Daftar Akun</Text>
            <Text style={styles.subtitle}>Mulai perjalanan Anda dengan DigiPrint</Text>

            <TouchableOpacity style={styles.photoPicker} onPress={pickImage}>
              {foto ? (
                <Image source={{ uri: foto.uri }} style={styles.previewImage} />
              ) : (
                <View style={styles.photoPlaceholder}>
                  <UserIcon size={40} color={theme.colors.textLight} />
                  <View style={styles.cameraIconBadge}>
                    <Camera size={14} color={theme.colors.white} />
                  </View>
                </View>
              )}
              <Text style={styles.photoPickerText}>
                {foto ? 'Ubah Foto Profil' : 'Tambah Foto Profil'}
              </Text>
            </TouchableOpacity>

            <CustomInput
              label="Nama Lengkap"
              placeholder="Masukkan nama lengkap"
              value={namaLengkap}
              onChangeText={setNamaLengkap}
              iconName="User"
              style={styles.input}
            />

            <CustomInput
              label="No Telepon"
              placeholder="0812xxxxxx"
              value={noTelepon}
              onChangeText={setNoTelepon}
              iconName="Phone"
              keyboardType="phone-pad"
              style={styles.input}
            />

            <CustomInput
              label="Alamat"
              placeholder="Masukkan alamat lengkap"
              value={alamat}
              onChangeText={setAlamat}
              iconName="MapPin"
              style={styles.input}
            />

            <CustomInput
              label="Email"
              placeholder="nama@email.com"
              value={email}
              onChangeText={setEmail}
              iconName="Mail"
              keyboardType="email-address"
              style={styles.input}
            />

            <CustomInput
              label="Kode Member (Opsional)"
              placeholder="Masukkan kode member"
              value={kodeMember}
              onChangeText={setKodeMember}
              iconName="CreditCard"
              style={styles.input}
            />

            <CustomInput
              label="Kategori Pelanggan"
              placeholder="Contoh: Regular, Member, VIP"
              value={kategoriPelanggan}
              onChangeText={setKategoriPelanggan}
              iconName="Tag"
              style={styles.input}
            />

            <CustomInput
              label="Password"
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
              title="Sign Up"
              onPress={handleRegister}
              loading={loading}
              style={styles.registerButton}
            />

            <View style={styles.footer}>
              <Text style={styles.footerText}>Sudah punya akun? </Text>
              <TouchableOpacity onPress={() => navigation?.goBack()}>
                <Text style={styles.footerLink}>Masuk Sekarang</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <LoadingScreen visible={loading} message="Memproses pendaftaran..." />
      <CustomAlert 
        {...alertConfig} 
        onClose={() => setAlertConfig(prev => ({ ...prev, visible: false }))} 
      />
    </SafeAreaView>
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
  },
  input: {
    marginBottom: 15,
  },
  registerButton: {
    marginTop: 15,
    marginBottom: 20,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: theme.colors.textLight,
  },
  footerLink: {
    fontSize: 14,
    color: theme.colors.primary,
    fontWeight: 'bold',
  },
  photoPicker: {
    alignItems: 'center',
    marginBottom: 20,
  },
  photoPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  previewImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 10,
  },
  cameraIconBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: theme.colors.primary,
    padding: 6,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: theme.colors.white,
  },
  photoPickerText: {
    fontSize: 14,
    color: theme.colors.primary,
    fontWeight: '600',
  },
});

export default RegisterScreen;
