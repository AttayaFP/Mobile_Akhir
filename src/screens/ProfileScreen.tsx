import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  Image,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import CustomAlert from '../components/CustomAlert';
import { launchImageLibrary } from 'react-native-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { wp, hp, rf, moderateScale } from '../theme/responsive';
import { theme } from '../theme';
import { useAuth } from '../context/AuthContext';
import { 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  LogOut, 
  ChevronRight, 
  CreditCard,
  Camera
} from 'lucide-react-native';
import { ipAddress, API_ENDPOINTS } from '../config/api';

const ProfileItem = ({ icon: Icon, label, value }: any) => (
  <View style={styles.infoItem}>
    <View style={styles.iconContainer}>
      <Icon size={20} color={theme.colors.primary} />
    </View>
    <View style={styles.infoTextContainer}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value || '-'}</Text>
    </View>
  </View>
);

const MenuButton = ({ icon: Icon, title, onPress, showBorder = true, color = theme.colors.text }: any) => (
  <TouchableOpacity 
    style={[styles.menuButton, showBorder && styles.menuBorder]} 
    onPress={onPress}
  >
    <View style={styles.menuLeft}>
      <View style={styles.menuIconContainer}>
        <Icon size={20} color={color} />
      </View>
      <Text style={[styles.menuTitle, { color }]}>{title}</Text>
    </View>
    <ChevronRight size={20} color={theme.colors.textLight} />
  </TouchableOpacity>
);

const ProfileScreen = ({ navigation }: any) => {
  const { user, token, logout, updateUser } = useAuth();
  const [updatingPhoto, setUpdatingPhoto] = React.useState(false);
  const [photoTimestamp, setPhotoTimestamp] = React.useState(Date.now());
  const [alertConfig, setAlertConfig] = React.useState({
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

  const getProfileImage = () => {
    if (user?.foto) {
      const baseUrl = user.foto.startsWith('http') 
        ? user.foto 
        : `${ipAddress}/storage/${user.foto}`;
      
      // Gunakan photoTimestamp yang stabil (hanya berubah saat upload berhasil)
      return `${baseUrl}?t=${photoTimestamp}`;
    }
    return 'https://ui-avatars.com/api/?name=' + (user?.nama_lengkap || 'User') + '&background=D946EF&color=fff&size=256';
  };

  const handleUpdatePhoto = async (photo: any) => {
    if (!token || !user) return;

    setUpdatingPhoto(true);
    try {
      const formData = new FormData();
      formData.append('foto', {
        uri: photo.uri,
        type: photo.type,
        name: photo.fileName || `profile_${user.id}_${Date.now()}.jpg`,
      });

      console.log('Updating photo to:', `${API_ENDPOINTS.PELANGGAN}/${user.id}`);
      
      // Menggunakan POST dengan parameter _method=PUT untuk file upload di Laravel
      formData.append('_method', 'PUT');

      const response = await fetch(`${API_ENDPOINTS.PELANGGAN}/${user.id}`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await response.json();
      console.log('Update Photo Response:', result);

      if (response.ok) {
        // Update local user context with new data
        const updatedUser = result.user || result.data || result;
        if (updatedUser && typeof updatedUser === 'object') {
          // Pastikan field foto ada di objek baru, jika tidak, pertahankan yang lama (tapi biasanya backend kirim yang baru)
          updateUser({ ...user, ...updatedUser });
          setPhotoTimestamp(Date.now());
        }
        showAlert('Berhasil', 'Foto profil berhasil diperbarui', 'success');
      } else {
        showAlert('Gagal', result.message || 'Gagal memperbarui foto profil', 'error');
      }
    } catch (error: any) {
      console.error('Update Photo Error:', error);
      showAlert('Error', 'Terjadi kesalahan saat mengunggah foto', 'error');
    } finally {
      setUpdatingPhoto(false);
    }
  };

  const pickImage = () => {
    launchImageLibrary({ mediaType: 'photo', quality: 0.5 }, (response) => {
      if (response.didCancel) return;
      if (response.errorCode) {
        showAlert('Error', response.errorMessage || 'Gagal mengambil gambar', 'error');
        return;
      }
      if (response.assets && response.assets.length > 0) {
        handleUpdatePhoto(response.assets[0]);
      }
    });
  };

  const handleLogout = () => {
    showAlert(
      'Konfirmasi Keluar',
      'Apakah Anda yakin ingin keluar dari akun ini?',
      'info',
      [
        { text: 'Batal', variant: 'outline', onPress: () => setAlertConfig(prev => ({ ...prev, visible: false })) },
        { 
          text: 'Keluar', 
          onPress: () => {
            setAlertConfig(prev => ({ ...prev, visible: false }));
            logout();
          }
        },
      ]
    );
  };

  const getCategoryBadgeStyle = () => {
    const category = user?.kategori_pelanggan;
    if (category === 'VIP') return styles.bgVip;
    if (category === 'Member') return styles.bgMember;
    return styles.bgRegular;
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header Profile */}
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.profileImageContainer}
            onPress={pickImage}
            disabled={updatingPhoto}
          >
            <Image 
              source={{ uri: getProfileImage() }} 
              style={styles.profileImage} 
            />
            <View style={styles.badgeContainer}>
              {updatingPhoto ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Camera size={14} color="#FFFFFF" />
              )}
            </View>
          </TouchableOpacity>
          
          <Text style={styles.userName}>{user?.nama_lengkap}</Text>
          <View style={[styles.categoryBadge, getCategoryBadgeStyle()]}>
            <Text style={styles.categoryText}>{user?.kategori_pelanggan || 'Regular'}</Text>
          </View>
        </View>

        {/* Content Section */}
        <View style={styles.content}>
          {/* Info Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Informasi Personal</Text>
            <ProfileItem icon={User} label="Nama Lengkap" value={user?.nama_lengkap} />
            <ProfileItem icon={Mail} label="Email" value={user?.email} />
            <ProfileItem icon={Phone} label="No. Telepon" value={user?.no_telepon} />
            <ProfileItem icon={MapPin} label="Alamat" value={user?.alamat} />
            <ProfileItem icon={CreditCard} label="Kode Member" value={user?.kode_member} />
          </View>

          {/* Menu Section */}
          <View style={styles.cardSection}>
            <Text style={styles.cardTitle}>Pengaturan & Lainnya</Text>
            <MenuButton icon={User} title="Edit Data Pelanggan" onPress={() => navigation.navigate('EditProfile')} />
            <MenuButton icon={LogOut} title="Keluar Akun" color="#EF4444" showBorder={false} onPress={handleLogout} />
          </View>

          <Text style={styles.versionText}>Versi Aplikasi 1.0.0</Text>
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
    backgroundColor: '#F9FAFB',
  },
  header: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    paddingVertical: hp(4),
    borderBottomLeftRadius: moderateScale(35),
    borderBottomRightRadius: moderateScale(35),
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  profileImageContainer: {
    position: 'relative',
    marginBottom: hp(2),
  },
  profileImage: {
    width: moderateScale(100),
    height: moderateScale(100),
    borderRadius: moderateScale(50),
    borderWidth: 4,
    borderColor: 'rgba(217, 70, 239, 0.1)',
  },
  badgeContainer: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: theme.colors.primary,
    padding: moderateScale(6),
    borderRadius: moderateScale(15),
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  userName: {
    fontSize: rf(22),
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: hp(1),
  },
  categoryBadge: {
    paddingHorizontal: wp(4),
    paddingVertical: hp(0.5),
    borderRadius: moderateScale(20),
  },
  categoryText: {
    color: '#FFFFFF',
    fontSize: rf(12),
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  content: {
    padding: wp(5),
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: moderateScale(25),
    padding: moderateScale(20),
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  cardSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: moderateScale(25),
    padding: moderateScale(20),
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    marginTop: 20,
  },
  bgVip: {
    backgroundColor: '#FBBF24',
  },
  bgMember: {
    backgroundColor: '#6366F1',
  },
  bgRegular: {
    backgroundColor: '#9CA3AF',
  },
  cardTitle: {
    fontSize: rf(14),
    fontWeight: 'bold',
    color: theme.colors.textLight,
    marginBottom: hp(2.5),
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(2.2),
  },
  iconContainer: {
    width: moderateScale(40),
    height: moderateScale(40),
    borderRadius: moderateScale(12),
    backgroundColor: 'rgba(217, 70, 239, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: wp(4),
  },
  infoTextContainer: {
    flex: 1,
  },
  infoLabel: {
    fontSize: rf(12),
    color: theme.colors.textLight,
    marginBottom: hp(0.2),
  },
  infoValue: {
    fontSize: rf(14),
    color: theme.colors.text,
    fontWeight: '600',
  },
  menuButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: hp(1.8),
  },
  menuBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuIconContainer: {
    width: moderateScale(40),
    alignItems: 'center',
    marginRight: wp(3),
  },
  menuTitle: {
    fontSize: rf(15),
    fontWeight: '600',
  },
  versionText: {
    textAlign: 'center',
    marginTop: hp(3),
    marginBottom: hp(1),
    color: theme.colors.textLight,
    fontSize: rf(12),
    fontStyle: 'italic',
  },
});

export default ProfileScreen;
