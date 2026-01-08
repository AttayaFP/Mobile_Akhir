import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Clipboard,
  StatusBar,
  TextInput,
  Image,
} from 'react-native';
import CustomAlert from '../components/CustomAlert';
import { SafeAreaView } from 'react-native-safe-area-context';
import { wp, hp, rf, moderateScale } from '../theme/responsive';
import { theme } from '../theme';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { 
  ChevronLeft, 
  Camera, 
  CreditCard, 
  Info, 
  Copy, 
  CheckCircle 
} from 'lucide-react-native';
import { API_ENDPOINTS } from '../config/api';
import { launchImageLibrary } from 'react-native-image-picker';
import LoadingScreen from './LoadingScreen';

const BANK_ACCOUNTS = [
  { bank: 'BCA', number: '1234567890', name: 'DigiPrint Indonesia' },
  { bank: 'Mandiri', number: '0987654321', name: 'DigiPrint Indonesia' },
  { bank: 'BNI', number: '1122334455', name: 'DigiPrint Indonesia' },
];

const CheckoutScreen = ({ navigation }: any) => {
  const { cartItems, clearCart } = useCart();
  const { user, token } = useAuth();
  const [keterangan, setKeterangan] = useState('');
  const [uangMuka, setUangMuka] = useState('');
  const [buktiPembayaran, setBuktiPembayaran] = useState<any>(null);
  const [metodePembayaran, setMetodePembayaran] = useState('Transfer Bank');
  const [selectedBank, setSelectedBank] = useState(BANK_ACCOUNTS[0]);
  const [fotoDesain, setFotoDesain] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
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

  const totalPrice = cartItems.reduce((acc, item) => acc + item.harga_per_satuan * item.jumlah, 0);

  const formatPrice = (price: number) => {
    return `Rp ${price.toLocaleString('id-ID')}`;
  };

  const copyToClipboard = (text: string) => {
    Clipboard.setString(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePickImage = async (type: 'bukti' | 'desain') => {
    const result = await launchImageLibrary({
      mediaType: 'photo',
      quality: 0.8,
    });

    if (result.assets && result.assets[0]) {
      if (type === 'bukti') {
        setBuktiPembayaran(result.assets[0]);
      } else {
        setFotoDesain(result.assets[0]);
      }
    }
  };

  const handleProcessOrder = async () => {
    if (cartItems.length === 0) {
      showAlert('Error', 'Keranjang kosong', 'error');
      return;
    }

    setLoading(true);
    try {
      // 1. Prepare FormData
      const formData = new FormData();
      const cleanUangMuka = uangMuka.replace(/[.,]/g, '');
      const finalPaymentMethod = metodePembayaran === 'Transfer Bank' 
        ? `Transfer Bank (${selectedBank.bank})` 
        : metodePembayaran;

      formData.append('id_pelanggan', user?.id.toString());
      formData.append('keterangan', keterangan);
      formData.append('uang_muka', cleanUangMuka || '0');
      formData.append('metode_pembayaran', finalPaymentMethod);
      
      // 2. Append items array
      cartItems.forEach((item, index) => {
        formData.append(`items[${index}][id_layanan]`, item.id.toString());
        formData.append(`items[${index}][jumlah]`, item.jumlah.toString());
      });

      // 3. Append Payment Proof if exists
      if (buktiPembayaran) {
        formData.append('bukti_pembayaran', {
          uri: buktiPembayaran.uri,
          type: buktiPembayaran.type,
          name: buktiPembayaran.fileName || `proof_${Date.now()}.jpg`,
        } as any);
      }

      // 4. Append Design Photo if exists
      if (fotoDesain) {
        formData.append('foto_desain', {
          uri: fotoDesain.uri,
          type: fotoDesain.type,
          name: fotoDesain.fileName || `design_${Date.now()}.jpg`,
        } as any);
      }

      // 5. API Call
      const response = await fetch(API_ENDPOINTS.PEMESANAN, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await response.json();
      
      if (response.ok) {
        showAlert(
          'Pesanan Berhasil!', 
          `Pesanan baru (Nota: ${result.no_nota}) berhasil dibuat!`, 
          'success',
          [
            {
              text: 'Lanjut Belanja',
              variant: 'outline',
              onPress: () => {
                setAlertConfig(prev => ({ ...prev, visible: false }));
                clearCart();
                navigation.navigate('Main', { screen: 'Home' });
              },
            },
            {
              text: 'Lihat Pesanan',
              onPress: () => {
                setAlertConfig(prev => ({ ...prev, visible: false }));
                clearCart();
                // Reset form
                setKeterangan('');
                setUangMuka('');
                setBuktiPembayaran(null);
                setFotoDesain(null);
                // Navigate to Orders
                navigation.navigate('Main', { screen: 'Orders' });
              },
            },
          ]
        );
      } else {
        throw new Error(result.message || 'Gagal memproses pesanan bulk');
      }
    } catch (error: any) {
      showAlert('Gagal Membuat Pesanan', error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <ChevronLeft size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Informasi Pembayaran</Text>
        <View style={styles.headerRightPlaceholder} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ringkasan Pesanan</Text>
          <View style={styles.summaryCard}>
            {cartItems.map((item) => (
              <View key={item.id} style={styles.summaryRow}>
                <Text style={styles.itemName} numberOfLines={1}>{item.nama_layanan} x{item.jumlah}</Text>
                <Text style={styles.itemPrice}>{formatPrice(item.harga_per_satuan * item.jumlah)}</Text>
              </View>
            ))}
            <View style={styles.divider} />
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total Tagihan</Text>
              <Text style={styles.totalPriceText}>{formatPrice(totalPrice)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Detail Pembayaran & Desain</Text>
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Metode Pembayaran</Text>
            <View style={styles.paymentMethods}>
              {['Transfer Bank', 'Dana', 'ShopeePay', 'OVO'].map((method) => (
                <TouchableOpacity 
                  key={method}
                  style={[
                    styles.methodButton,
                    metodePembayaran === method && styles.methodButtonActive
                  ]}
                  onPress={() => setMetodePembayaran(method)}
                >
                  <Text style={[
                    styles.methodText,
                    metodePembayaran === method && styles.methodTextActive
                  ]}>{method}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {metodePembayaran === 'Transfer Bank' && (
            <View style={styles.bankSection}>
              <Text style={styles.subLabel}>Pilih Bank</Text>
              <View style={styles.bankList}>
                {BANK_ACCOUNTS.map((item) => (
                  <TouchableOpacity 
                    key={item.bank}
                    style={[
                      styles.bankOption,
                      selectedBank.bank === item.bank && styles.bankOptionActive
                    ]}
                    onPress={() => setSelectedBank(item)}
                  >
                    <Text style={[
                      styles.bankName,
                      selectedBank.bank === item.bank && styles.bankNameActive
                    ]}>{item.bank}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.accountCard}>
                <View>
                  <Text style={styles.accountLabel}>Nomor Rekening</Text>
                  <Text style={styles.accountNumber}>{selectedBank.number}</Text>
                  <Text style={styles.accountHolder}>a.n {selectedBank.name}</Text>
                </View>
                <TouchableOpacity 
                  style={styles.copyButton}
                  onPress={() => copyToClipboard(selectedBank.number)}
                >
                  {copied ? <CheckCircle size={18} color="#D946EF" /> : <Copy size={18} color={theme.colors.textLight} />}
                  <Text style={[styles.copyText, copied && styles.textMagenta]}>{copied ? 'Tersalin' : 'Salin'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Uang Muka (DP)</Text>
            <View style={styles.inputContainer}>
              <CreditCard size={20} color={theme.colors.textLight} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Masukkan nominal DP (misal: 50000)"
                placeholderTextColor={theme.colors.textLight}
                keyboardType="numeric"
                value={uangMuka}
                onChangeText={setUangMuka}
              />
            </View>
            <View style={styles.infoAlert}>
              <Info size={14} color={theme.colors.primary} />
              <Text style={styles.infoText}>Min DP: Regular 50%, Member 30%, VIP 0%</Text>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Bukti Pembayaran</Text>
            <TouchableOpacity style={styles.uploadBox} onPress={() => handlePickImage('bukti')}>
              {buktiPembayaran ? (
                <Image source={{ uri: buktiPembayaran.uri }} style={styles.uploadedImage} />
              ) : (
                <>
                  <Camera size={30} color={theme.colors.border} />
                  <Text style={styles.uploadText}>Upload struk/bukti transfer</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Foto Desain (Opsional)</Text>
            <TouchableOpacity style={styles.uploadBoxSmall} onPress={() => handlePickImage('desain')}>
              {fotoDesain ? (
                <Image source={{ uri: fotoDesain.uri }} style={styles.uploadedImage} />
              ) : (
                <>
                  <Camera size={24} color={theme.colors.border} />
                  <Text style={styles.uploadText}>Upload desain yang diinginkan</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Keterangan Tambahan</Text>
            <View style={styles.textAreaContainer}>
              <TextInput
                style={styles.textArea}
                placeholder="Contoh: Ukuran kertas, warna, atau catatan khusus lainnya..."
                placeholderTextColor={theme.colors.textLight}
                multiline
                numberOfLines={4}
                value={keterangan}
                onChangeText={setKeterangan}
              />
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Footer Button */}
      <View style={styles.footer}>
        <TouchableOpacity 
          style={styles.payButton} 
          onPress={handleProcessOrder}
          disabled={loading}
        >
          <Text style={styles.payButtonText}>Konfirmasi Pesanan</Text>
        </TouchableOpacity>
      </View>
      <LoadingScreen visible={loading} message="Memproses pesanan..." />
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: wp(5),
    paddingVertical: hp(2),
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  backButton: {
    padding: moderateScale(8),
  },
  headerTitle: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  headerRightPlaceholder: {
    width: moderateScale(40),
  },
  scrollContent: {
    padding: wp(5),
    paddingBottom: hp(15),
  },
  section: {
    marginBottom: hp(3),
  },
  sectionTitle: {
    fontSize: rf(16),
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: hp(2),
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: moderateScale(20),
    padding: moderateScale(20),
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: hp(1.2),
  },
  itemName: {
    flex: 1,
    fontSize: rf(14),
    color: theme.colors.text,
  },
  itemPrice: {
    fontSize: rf(14),
    fontWeight: '600',
    color: theme.colors.text,
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: hp(2),
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: rf(14),
    color: theme.colors.textLight,
  },
  totalPriceText: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  inputGroup: {
    marginBottom: hp(2.5),
  },
  label: {
    fontSize: rf(14),
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: hp(1),
    marginLeft: moderateScale(4),
  },
  textAreaContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: moderateScale(15),
    paddingHorizontal: moderateScale(15),
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  textArea: {
    fontSize: rf(14),
    color: theme.colors.text,
    minHeight: hp(12),
    textAlignVertical: 'top',
    paddingTop: moderateScale(12),
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: moderateScale(15),
    paddingHorizontal: moderateScale(15),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    height: hp(7),
    minHeight: 50,
  },
  inputIcon: {
    marginRight: moderateScale(12),
  },
  input: {
    flex: 1,
    fontSize: rf(14),
    color: theme.colors.text,
  },
  infoAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(217, 70, 239, 0.05)',
    padding: moderateScale(10),
    borderRadius: moderateScale(10),
    marginTop: hp(1),
    gap: moderateScale(8),
  },
  infoText: {
    fontSize: rf(11),
    color: theme.colors.primary,
    fontWeight: '500',
  },
  uploadBox: {
    width: '100%',
    height: hp(22),
    minHeight: 160,
    backgroundColor: '#FFFFFF',
    borderRadius: moderateScale(20),
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  paymentMethods: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: moderateScale(10),
    marginTop: hp(0.5),
  },
  methodButton: {
    paddingHorizontal: moderateScale(15),
    paddingVertical: moderateScale(10),
    borderRadius: moderateScale(12),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  methodButtonActive: {
    borderColor: theme.colors.primary,
    backgroundColor: 'rgba(217, 70, 239, 0.05)',
  },
  methodText: {
    fontSize: rf(13),
    color: theme.colors.textLight,
    fontWeight: '500',
  },
  methodTextActive: {
    color: theme.colors.primary,
    fontWeight: 'bold',
  },
  bankSection: {
    backgroundColor: '#F9FAFB',
    borderRadius: moderateScale(15),
    padding: moderateScale(15),
    marginBottom: hp(2.5),
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  subLabel: {
    fontSize: rf(12),
    fontWeight: '600',
    color: theme.colors.textLight,
    marginBottom: hp(1.2),
    textTransform: 'uppercase',
  },
  bankList: {
    flexDirection: 'row',
    gap: moderateScale(10),
    marginBottom: hp(2),
  },
  bankOption: {
    flex: 1,
    height: hp(6),
    minHeight: 40,
    backgroundColor: '#FFFFFF',
    borderRadius: moderateScale(10),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bankOptionActive: {
    borderColor: theme.colors.primary,
    backgroundColor: 'rgba(217, 70, 239, 0.05)',
  },
  bankName: {
    fontSize: rf(14),
    fontWeight: 'bold',
    color: theme.colors.textLight,
  },
  bankNameActive: {
    color: theme.colors.primary,
  },
  accountCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: moderateScale(12),
    padding: moderateScale(15),
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  accountLabel: {
    fontSize: rf(11),
    color: theme.colors.textLight,
    marginBottom: moderateScale(2),
  },
  accountNumber: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: theme.colors.text,
    letterSpacing: 1,
  },
  accountHolder: {
    fontSize: rf(12),
    color: theme.colors.text,
    marginTop: moderateScale(2),
  },
  copyButton: {
    alignItems: 'center',
    gap: moderateScale(4),
  },
  copyText: {
    fontSize: rf(10),
    color: theme.colors.textLight,
    fontWeight: '600',
  },
  textMagenta: {
    color: '#D946EF',
  },
  uploadBoxSmall: {
    width: '100%',
    height: hp(15),
    minHeight: 100,
    backgroundColor: '#FFFFFF',
    borderRadius: moderateScale(20),
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  uploadText: {
    marginTop: hp(1),
    fontSize: rf(12),
    color: theme.colors.textLight,
    textAlign: 'center',
    paddingHorizontal: wp(10),
  },
  uploadedImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    padding: wp(5),
    paddingBottom: hp(4),
    borderTopLeftRadius: moderateScale(30),
    borderTopRightRadius: moderateScale(30),
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  payButton: {
    backgroundColor: theme.colors.primary,
    height: hp(7.5),
    minHeight: 55,
    borderRadius: moderateScale(15),
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
  },
  payButtonText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: 'bold',
  },
});

export default CheckoutScreen;
