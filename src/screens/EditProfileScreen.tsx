import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import CustomAlert from '../components/CustomAlert';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, User, Mail, Phone, MapPin } from 'lucide-react-native';
import { theme } from '../theme';
import { useAuth } from '../context/AuthContext';
import { wp, hp, rf, moderateScale } from '../theme/responsive';
import { API_ENDPOINTS } from '../config/api';

const InputField = ({ label, value, onChangeText, icon: Icon, keyboardType = 'default', multiline = false }: any) => (
  <View style={styles.inputGroup}>
    <Text style={styles.label}>{label}</Text>
    <View style={[styles.inputContainer, multiline && styles.textAreaContainer]}>
      <Icon size={20} color={theme.colors.textLight} style={styles.inputIcon} />
      <TextInput
        style={[styles.input, multiline && styles.textArea]}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        multiline={multiline}
        placeholder={`Masukkan ${label.toLowerCase()}`}
        placeholderTextColor="#9CA3AF"
      />
    </View>
  </View>
);

const EditProfileScreen = ({ navigation }: any) => {
  const { user, token, updateUser } = useAuth();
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

  const [formData, setFormData] = useState({
    nama_lengkap: user?.nama_lengkap || '',
    email: user?.email || '',
    no_telepon: user?.no_telepon || '',
    alamat: user?.alamat || '',
  });

  const handleSave = async () => {
    if (!formData.nama_lengkap || !formData.email || !formData.no_telepon || !formData.alamat) {
      showAlert('Error', 'Semua field harus diisi', 'error');
      return;
    }

    setLoading(true);
    try {
      const form = new FormData();
      form.append('nama_lengkap', formData.nama_lengkap);
      form.append('email', formData.email);
      form.append('no_telepon', formData.no_telepon);
      form.append('alamat', formData.alamat);
      form.append('_method', 'PUT');

      const response = await fetch(`${API_ENDPOINTS.PELANGGAN}/${user?.id}`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: form,
      });

      const result = await response.json();
      console.log('Update Profile Response:', result);

      if (response.ok) {
        const updatedUser = result.user || result.data || result;
        updateUser({ ...user, ...updatedUser });
        showAlert('Berhasil', 'Data profil berhasil diperbarui', 'success', [
          { text: 'OK', onPress: () => {
            setAlertConfig(prev => ({ ...prev, visible: false }));
            navigation.goBack();
          }}
        ]);
      } else {
        showAlert('Gagal', result.message || 'Gagal memperbarui profil', 'error');
      }
    } catch (error) {
      console.error('Update Profile Error:', error);
      showAlert('Error', 'Terjadi kesalahan jaringan', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <ChevronLeft size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Data Pelanggan</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.form}>
          <InputField
            label="Nama Lengkap"
            value={formData.nama_lengkap}
            onChangeText={(text: string) => setFormData({ ...formData, nama_lengkap: text })}
            icon={User}
          />

          <InputField
            label="Email"
            value={formData.email}
            onChangeText={(text: string) => setFormData({ ...formData, email: text })}
            icon={Mail}
            keyboardType="email-address"
          />

          <InputField
            label="No. Telepon"
            value={formData.no_telepon}
            onChangeText={(text: string) => setFormData({ ...formData, no_telepon: text })}
            icon={Phone}
            keyboardType="phone-pad"
          />

          <InputField
            label="Alamat"
            value={formData.alamat}
            onChangeText={(text: string) => setFormData({ ...formData, alamat: text })}
            icon={MapPin}
            multiline={true}
          />

          <TouchableOpacity
            style={[styles.saveButton, loading && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveButtonText}>Simpan Perubahan</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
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
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: wp(4),
    paddingVertical: hp(2),
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  headerRight: {
    width: 40,
  },
  scrollContent: {
    paddingHorizontal: wp(5),
    paddingVertical: hp(3),
  },
  form: {
    gap: hp(2.5),
  },
  inputGroup: {
    gap: hp(0.8),
  },
  label: {
    fontSize: rf(14),
    fontWeight: '600',
    color: theme.colors.text,
    marginLeft: 4,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: moderateScale(15),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 15,
  },
  textAreaContainer: {
    alignItems: 'flex-start',
    paddingTop: 12,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: hp(6),
    fontSize: rf(14),
    color: theme.colors.text,
  },
  textArea: {
    height: hp(12),
    textAlignVertical: 'top',
  },
  saveButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: moderateScale(15),
    height: hp(7),
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: hp(2),
    elevation: 4,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: 'bold',
  },
});

export default EditProfileScreen;
