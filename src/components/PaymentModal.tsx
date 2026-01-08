import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Image,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import CustomAlert from './CustomAlert';
import { X, Upload, CreditCard, Wallet, Banknote, Smartphone } from 'lucide-react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { theme } from '../theme';
import { API_ENDPOINTS } from '../config/api';
import { useAuth } from '../context/AuthContext';

interface PaymentModalProps {
  visible: boolean;
  onClose: () => void;
  order: any;
  onPaymentSuccess: () => void;
}

const PAYMENT_METHODS = [
  { label: 'Transfer Bank', value: 'Transfer Bank', icon: CreditCard },
  { label: 'Cash/Tunai', value: 'Cash', icon: Banknote },
  { label: 'E-Wallet', value: 'E-Wallet', icon: Wallet },
  { label: 'QRIS', value: 'QRIS', icon: Smartphone },
];

const PaymentModal: React.FC<PaymentModalProps> = ({
  visible,
  onClose,
  order,
  onPaymentSuccess,
}) => {
  const { token } = useAuth();
  const [jumlahBayar, setJumlahBayar] = useState('');
  const [metodePembayaran, setMetodePembayaran] = useState('');
  const [buktiPembayaran, setBuktiPembayaran] = useState<any>(null);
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

  if (!order) return null;

  const sisaPembayaran = Math.round((parseFloat(order.total_harga) || 0) - (parseFloat(order.uang_muka) || 0));
  const jumlahBayarNumber = Math.round(parseFloat(jumlahBayar.replace(/[^0-9]/g, '')) || 0);

  const formatPrice = (price: number) => {
    return `Rp ${price.toLocaleString('id-ID')}`;
  };

  const handleJumlahChange = (text: string) => {
    const numericValue = text.replace(/[^0-9]/g, '');
    setJumlahBayar(numericValue);
  };

  const handleImagePick = () => {
    launchImageLibrary(
      {
        mediaType: 'photo',
        quality: 0.8,
        maxWidth: 1024,
        maxHeight: 1024,
      },
      (response) => {
        if (response.didCancel) {
          return;
        }
        if (response.errorCode) {
          showAlert('Error', 'Gagal memilih gambar', 'error');
          return;
        }
        if (response.assets && response.assets[0]) {
          setBuktiPembayaran(response.assets[0]);
        }
      }
    );
  };

  const handleSubmit = async () => {
    if (!jumlahBayar || jumlahBayarNumber <= 0) {
      showAlert('Error', 'Masukkan jumlah pembayaran', 'error');
      return;
    }

    console.log('Validating payment:', { jumlahBayarNumber, sisaPembayaran });
    if (jumlahBayarNumber > sisaPembayaran) {
      showAlert(
        'Error',
        `Jumlah pembayaran (${formatPrice(jumlahBayarNumber)}) tidak boleh melebihi sisa pembayaran (${formatPrice(sisaPembayaran)})`,
        'error'
      );
      return;
    }

    if (!metodePembayaran) {
      showAlert('Error', 'Pilih metode pembayaran', 'error');
      return;
    }

    if (!buktiPembayaran) {
      showAlert('Error', 'Upload bukti pembayaran', 'error');
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('jumlah_bayar', jumlahBayarNumber.toString());
      formData.append('metode_pembayaran', metodePembayaran);
      formData.append('bukti_pembayaran', {
        uri: buktiPembayaran.uri,
        type: buktiPembayaran.type || 'image/jpeg',
        name: buktiPembayaran.fileName || 'bukti-pembayaran.jpg',
      } as any);
      formData.append('_method', 'PUT');

      const response = await fetch(`${API_ENDPOINTS.PEMESANAN}/${order.id}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        },
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        const isLunas = jumlahBayarNumber === sisaPembayaran;
        showAlert(
          'Berhasil!',
          isLunas
            ? 'Pembayaran lunas! Terima kasih.'
            : `Pembayaran berhasil. Sisa: ${formatPrice(sisaPembayaran - jumlahBayarNumber)}`,
          'success',
          [
            {
              text: 'OK',
              onPress: () => {
                setAlertConfig(prev => ({ ...prev, visible: false }));
                onPaymentSuccess();
                resetForm();
              },
            },
          ]
        );
      } else {
        showAlert('Error', data.message || 'Gagal memproses pembayaran', 'error');
      }
    } catch (error) {
      console.error('Payment error:', error);
      showAlert('Error', 'Terjadi kesalahan saat memproses pembayaran', 'error');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setJumlahBayar('');
    setMetodePembayaran('');
    setBuktiPembayaran(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true}>
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Pembayaran</Text>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <X size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Order Info */}
            <View style={styles.orderInfo}>
              <Text style={styles.orderLabel}>No. Nota</Text>
              <Text style={styles.orderValue}>#{order.no_nota}</Text>

              <View style={styles.divider} />

              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Total Harga</Text>
                <Text style={styles.priceValue}>{formatPrice(order.total_harga)}</Text>
              </View>

              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Sudah Dibayar</Text>
                <Text style={styles.pricePaid}>{formatPrice(order.uang_muka || 0)}</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.priceRow}>
                <Text style={styles.remainingLabel}>Sisa Pembayaran</Text>
                <Text style={styles.remainingValue}>{formatPrice(sisaPembayaran)}</Text>
              </View>
            </View>

            {/* Input Jumlah Bayar */}
            <View style={styles.inputSection}>
              <Text style={styles.inputLabel}>Jumlah Pembayaran</Text>
              <View style={styles.inputContainer}>
                <Text style={styles.currencyPrefix}>Rp</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  keyboardType="numeric"
                  value={jumlahBayar ? parseInt(jumlahBayar, 10).toLocaleString('id-ID') : ''}
                  onChangeText={handleJumlahChange}
                />
              </View>
              {jumlahBayarNumber > 0 && (
                <Text
                  style={[
                    styles.validationText,
                    jumlahBayarNumber > sisaPembayaran && styles.errorText,
                  ]}
                >
                  {jumlahBayarNumber > sisaPembayaran
                    ? '⚠️ Melebihi sisa pembayaran'
                    : jumlahBayarNumber === sisaPembayaran
                    ? '✓ Pembayaran akan lunas'
                    : `Sisa setelah bayar: ${formatPrice(sisaPembayaran - jumlahBayarNumber)}`}
                </Text>
              )}
            </View>

            {/* Metode Pembayaran */}
            <View style={styles.inputSection}>
              <Text style={styles.inputLabel}>Metode Pembayaran</Text>
              <View style={styles.methodGrid}>
                {PAYMENT_METHODS.map((method) => {
                  const Icon = method.icon;
                  const isSelected = metodePembayaran === method.value;
                  return (
                    <TouchableOpacity
                      key={method.value}
                      style={[styles.methodCard, isSelected && styles.methodCardSelected]}
                      onPress={() => setMetodePembayaran(method.value)}
                    >
                      <Icon
                        size={24}
                        color={isSelected ? theme.colors.primary : theme.colors.textLight}
                      />
                      <Text
                        style={[styles.methodText, isSelected && styles.methodTextSelected]}
                      >
                        {method.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Upload Bukti */}
            <View style={styles.inputSection}>
              <Text style={styles.inputLabel}>Bukti Pembayaran</Text>
              <TouchableOpacity style={styles.uploadButton} onPress={handleImagePick}>
                <Upload size={20} color={theme.colors.primary} />
                <Text style={styles.uploadText}>
                  {buktiPembayaran ? 'Ganti Bukti' : 'Upload Bukti'}
                </Text>
              </TouchableOpacity>

              {buktiPembayaran && (
                <View style={styles.imagePreview}>
                  <Image source={{ uri: buktiPembayaran.uri }} style={styles.previewImage} />
                  <TouchableOpacity
                    style={styles.removeImageButton}
                    onPress={() => setBuktiPembayaran(null)}
                  >
                    <X size={16} color="#FFF" />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </ScrollView>

          {/* Submit Button */}
          <TouchableOpacity
            style={[
              styles.submitButton,
              (!jumlahBayar ||
                !metodePembayaran ||
                !buktiPembayaran ||
                jumlahBayarNumber > sisaPembayaran ||
                loading) &&
                styles.submitButtonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={
              !jumlahBayar ||
              !metodePembayaran ||
              !buktiPembayaran ||
              jumlahBayarNumber > sisaPembayaran ||
              loading
            }
          >
            {loading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.submitButtonText}>Kirim Pembayaran</Text>
            )}
          </TouchableOpacity>
          <CustomAlert 
            {...alertConfig} 
            onClose={() => setAlertConfig(prev => ({ ...prev, visible: false }))} 
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  closeButton: {
    padding: 4,
  },
  orderInfo: {
    backgroundColor: '#F9FAFB',
    margin: 20,
    padding: 16,
    borderRadius: 16,
  },
  orderLabel: {
    fontSize: 12,
    color: theme.colors.textLight,
    marginBottom: 4,
  },
  orderValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 12,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  priceLabel: {
    fontSize: 14,
    color: theme.colors.textLight,
  },
  priceValue: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
  },
  pricePaid: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10B981',
  },
  remainingLabel: {
    fontSize: 15,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  remainingValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  inputSection: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
  },
  currencyPrefix: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: theme.colors.text,
    paddingVertical: 12,
  },
  validationText: {
    fontSize: 12,
    color: '#10B981',
    marginTop: 6,
  },
  errorText: {
    color: '#EF4444',
  },
  methodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  methodCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    padding: 16,
    alignItems: 'center',
    gap: 8,
  },
  methodCardSelected: {
    backgroundColor: '#EEF2FF',
    borderColor: theme.colors.primary,
  },
  methodText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textLight,
    textAlign: 'center',
  },
  methodTextSelected: {
    color: theme.colors.primary,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    borderStyle: 'dashed',
    padding: 16,
    gap: 8,
  },
  uploadText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.primary,
  },
  imagePreview: {
    marginTop: 12,
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    resizeMode: 'cover',
  },
  removeImageButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 20,
    padding: 8,
  },
  submitButton: {
    backgroundColor: theme.colors.primary,
    marginHorizontal: 20,
    marginTop: 12,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFF',
  },
});

export default PaymentModal;
