import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  StatusBar,
  Image,
  DeviceEventEmitter,
  TouchableOpacity,
} from 'react-native';
import CustomAlert from '../components/CustomAlert';
import { SafeAreaView } from 'react-native-safe-area-context';
import { wp, hp, rf, moderateScale } from '../theme/responsive';
import { theme } from '../theme';
import { useAuth } from '../context/AuthContext';
import { API_ENDPOINTS, ipAddress } from '../config/api';
import { 
  ArrowLeft,
  Clock, 
  CheckCircle2, 
  Truck,
  AlertCircle,
  CreditCard,
  Calendar,
  CheckCircle,
  Package,
} from 'lucide-react-native';
import { showPaymentReminder } from '../services/NotificationService';
import PaymentModal from '../components/PaymentModal';
import LoadingScreen from './LoadingScreen';

const OrderDetailScreen = ({ route, navigation }: any) => {
  const { no_nota } = route.params;
  const { user, token } = useAuth();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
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

  const fetchOrderDetail = useCallback(async () => {
    if (!user?.id || !no_nota) return;

    try {
      // Direct call to get orders for this user
      const response = await fetch(`${API_ENDPOINTS.PEMESANAN}?id_pelanggan=${user.id}`, {
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        // Find the specific order with no_nota
        // Data from API is usually per item, so we need to group them if there are multiple items for one no_nota
        const filteredItems = data.filter((item: any) => item.no_nota === no_nota);
        
        if (filteredItems.length > 0) {
          // Calculate cumulative totals from all items in this order
          const totalHarga = filteredItems.reduce((sum: number, item: any) => sum + (parseFloat(item.total_harga) || 0), 0);
          // DP is usually per order, so we take it once from the first item
          const totalUangMuka = parseFloat(filteredItems[0].uang_muka) || 0;
          
          const firstItem = filteredItems[0];
          const groupedOrder = {
            ...firstItem,
            total_harga: totalHarga,
            uang_muka: totalUangMuka,
            items: filteredItems.map((item: any) => ({
              layanan: item.layanan,
              jumlah: item.jumlah,
              keterangan: item.keterangan,
              foto_desain: item.foto_desain,
              total_harga: item.total_harga,
              nama_layanan: item.layanan?.nama_layanan,
            }))
          };
          setOrder(groupedOrder);
          console.log('Current Order Status:', groupedOrder.status_pesanan);

          // Logic for Payment Reminder
          const remaining = totalHarga - totalUangMuka;
          if (remaining > 0 && groupedOrder.status_pembayaran !== 'Lunas') {
            console.log('Order has remaining balance, triggering reminder');
            showPaymentReminder(no_nota, remaining);
          }


          // Logic for Order Arrived Notification (Client-side trigger if needed)
          if (groupedOrder.status_pesanan === 'Telah Sampai Tujuan') {
             // We can optionally trigger a local notification here if we want to ensure they see it
             // but usually push notification handles this. 
             // keeping it commented out or simple log to avoid loop
             console.log('Order is Arrived (Telah Sampai Tujuan)');
          }
        } else {
          console.warn('Order not found for no_nota:', no_nota);
        }
      }
    } catch (error) {
      console.error('Failed to fetch order detail:', error);
    } finally {
      setLoading(false);
    }
  }, [user?.id, token, no_nota]);

  const handleMarkAsComplete = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_ENDPOINTS.PEMESANAN}/${order.id}`, {
        method: 'PUT', // Assuming PUT for updates
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          status_pesanan: 'Selesai',
        }),
      });

      if (response.ok) {
        showAlert('Sukses', 'Pesanan telah selesai! Terima kasih.', 'success');
        // cancelOrderFollowUp(no_nota); // No longer needed
        fetchOrderDetail();
      } else {
        const errorData = await response.json();
        showAlert('Gagal', errorData.message || 'Gagal memperbarui status pesanan.', 'error');
      }
    } catch (error) {
      console.error('Failed to complete order:', error);
      showAlert('Error', 'Terjadi kesalahan saat menghubungi server.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handlePrintInvoice = () => {
    navigation.navigate('Invoice', { no_nota: no_nota });
  };

  useEffect(() => {
    fetchOrderDetail();

    // Listen for notification events to refresh status live
    const subscription = DeviceEventEmitter.addListener('notificationReceived', (remoteMessage) => {
      const data = remoteMessage.data || remoteMessage.notification?.data;
      if (data?.no_nota === no_nota) {
        console.log('Notification received for this order, refreshing...');
        fetchOrderDetail();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [fetchOrderDetail, no_nota]);

  const calculateRemainingPayment = (orderData: any) => {
    return orderData.total_harga - (orderData.uang_muka || 0);
  };

  const formatPrice = (price: number) => {
    return `Rp ${price?.toLocaleString('id-ID') || 0}`;
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'Pending':
        return { icon: <Clock size={20} color="#F59E0B" />, color: '#FEF3C7', textColor: '#F59E0B', label: 'Menunggu' };
      case 'Proses':
        return { icon: <Truck size={20} color="#3B82F6" />, color: '#DBEAFE', textColor: '#3B82F6', label: 'Diproses' };
      case 'Selesai':
        return { icon: <CheckCircle2 size={20} color="#10B981" />, color: '#D1FAE5', textColor: '#10B981', label: 'Selesai' };
      case 'Telah Sampai Tujuan':
      case 'Telah sampai tujuan':
      case 'Sampai':
      case 'sampai':
        return { icon: <Package size={20} color="#10B981" />, color: '#D1FAE5', textColor: '#10B981', label: 'Telah Sampai Tujuan' };
      case 'Dikirim':
      case 'Diambil':
        return { icon: <Truck size={20} color="#8B5CF6" />, color: '#EDE9FE', textColor: '#8B5CF6', label: status };
      default:
        return { icon: <AlertCircle size={20} color="#6B7280" />, color: '#F3F4F6', textColor: '#6B7280', label: status };
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <LoadingScreen visible={true} message="Memuat detail pesanan..." />
      </View>
    );
  }

  if (!order) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <ArrowLeft size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Detail Pesanan</Text>
          <View style={styles.headerRight} />
        </View>
        <View style={styles.emptyContainer}>
          <AlertCircle size={64} color={theme.colors.border} />
          <Text style={styles.emptyText}>Pesanan tidak ditemukan</Text>
        </View>
      </SafeAreaView>
    );
  }

  const statusInfo = getStatusInfo(order.status_pesanan);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ArrowLeft size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Detail Pesanan</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Status Card */}
        <View style={[styles.statusCard, { backgroundColor: statusInfo.color }]}>
          <View style={styles.statusRow}>
            {statusInfo.icon}
            <Text style={[styles.statusText, { color: statusInfo.textColor }]}>
              Pesanan {statusInfo.label}
            </Text>
          </View>
          <Text style={styles.statusDescription}>
            Nomor Nota: {order.no_nota}
          </Text>
        </View>

        {/* Order Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Informasi Pesanan</Text>
          <View style={styles.infoRow}>
            <Calendar size={18} color={theme.colors.textLight} />
            <Text style={styles.infoText}>{formatDate(order.tanggal_pesan)}</Text>
          </View>
          <View style={styles.infoRow}>
            <CreditCard size={18} color={theme.colors.textLight} />
            <Text style={styles.infoText}>Metode: {order.metode_pembayaran || 'Belum dipilih'}</Text>
          </View>
        </View>

        {/* Items */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Layanan yang Dipesan</Text>
          {order.items.map((item: any, index: number) => (
            <View key={index} style={styles.itemCard}>
              <View style={styles.itemMain}>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName}>{item.layanan.nama_layanan}</Text>
                  <Text style={styles.itemQty}>Jumlah: {item.jumlah}</Text>
                  {item.keterangan && (
                    <Text style={styles.itemDesc}>{item.keterangan}</Text>
                  )}
                </View>
                {(item.foto_desain || item.layanan?.foto_layanan) && (
                  <Image 
                    source={{ 
                      uri: item.foto_desain 
                        ? `${ipAddress}/storage/${item.foto_desain}` 
                        : `${ipAddress}/storage/${item.layanan.foto_layanan}`
                    }} 
                    style={styles.itemImage}
                  />
                )}
              </View>
            </View>
          ))}
        </View>

        {/* Payment Summary */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ringkasan Pembayaran</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Harga</Text>
            <Text style={styles.summaryValue}>{formatPrice(order.total_harga)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Uang Muka (DP)</Text>
            <Text style={styles.summaryValue}>{formatPrice(order.uang_muka)}</Text>
          </View>
          <View style={[styles.summaryRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Sisa Tagihan</Text>
            <Text style={styles.totalValue}>{formatPrice(calculateRemainingPayment(order))}</Text>
          </View>
          
          <View style={styles.paymentStatusBadge}>
            <Text style={[
              styles.paymentStatusText, 
              order.status_pembayaran === 'Lunas' ? styles.statusLunas : styles.statusBelumLunas
            ]}>
              Status: {order.status_pembayaran}
            </Text>
          </View>
        </View>

        {order.status_pembayaran !== 'Lunas' && (
          <TouchableOpacity 
            style={styles.payButton}
            onPress={() => setPaymentModalVisible(true)}
          >
            <CreditCard size={20} color="#FFF" />
            <Text style={styles.payButtonText}>Bayar Sisa Tagihan</Text>
          </TouchableOpacity>
        )}

        {/* Button Konfirmasi Selesai - ONLY for Sampai/Telah Sampai Tujuan */}
        {(order.status_pesanan?.toLowerCase().includes('sampai') || order.status_pesanan === 'Telah Sampai Tujuan') && (
          <TouchableOpacity 
            style={styles.completeButton}
            onPress={handleMarkAsComplete}
          >
            <CheckCircle size={20} color="#FFF" />
            <Text style={styles.payButtonText}>Konfirmasi Selesai</Text>
          </TouchableOpacity>
        )}

        {(['Dikirim', 'Diambil', 'Selesai', 'Telah Sampai Tujuan', 'Telah sampai tujuan', 'Sampai', 'sampai'].includes(order.status_pesanan)) && (
          <TouchableOpacity 
            style={styles.invoiceButton}
            onPress={handlePrintInvoice}
          >
            <CreditCard size={20} color="#FFF" />
            <Text style={styles.payButtonText}>Cetak Faktur Pembelian</Text>
          </TouchableOpacity>
        )}

        <View style={styles.bottomSpacing} />
      </ScrollView>

      <PaymentModal
        visible={paymentModalVisible}
        onClose={() => setPaymentModalVisible(false)}
        order={order}
        onPaymentSuccess={() => {
          fetchOrderDetail();
        }}
      />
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: wp(5),
    paddingVertical: hp(2),
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerTitle: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  scrollContent: {
    padding: wp(5),
  },
  statusCard: {
    borderRadius: moderateScale(16),
    padding: moderateScale(16),
    marginBottom: hp(3),
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: moderateScale(10),
    marginBottom: hp(0.5),
  },
  statusText: {
    fontSize: rf(16),
    fontWeight: 'bold',
  },
  statusDescription: {
    fontSize: rf(14),
    color: theme.colors.textLight,
    marginLeft: moderateScale(30),
  },
  section: {
    marginBottom: hp(3),
  },
  sectionTitle: {
    fontSize: rf(16),
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: hp(1.5),
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: moderateScale(10),
    marginBottom: hp(1),
  },
  infoText: {
    fontSize: rf(14),
    color: theme.colors.text,
  },
  itemCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: moderateScale(12),
    padding: moderateScale(12),
    marginBottom: hp(1.5),
  },
  itemMain: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  itemInfo: {
    flex: 1,
    marginRight: moderateScale(10),
  },
  itemName: {
    fontSize: rf(14),
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: moderateScale(4),
  },
  itemQty: {
    fontSize: rf(12),
    color: theme.colors.textLight,
    marginBottom: moderateScale(4),
  },
  itemDesc: {
    fontSize: rf(12),
    color: theme.colors.textLight,
    fontStyle: 'italic',
  },
  itemImage: {
    width: moderateScale(60),
    height: moderateScale(60),
    borderRadius: moderateScale(8),
    backgroundColor: '#E5E7EB',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: hp(1),
  },
  summaryLabel: {
    fontSize: rf(14),
    color: theme.colors.textLight,
  },
  summaryValue: {
    fontSize: rf(14),
    color: theme.colors.text,
    fontWeight: '500',
  },
  totalRow: {
    marginTop: hp(1),
    paddingTop: hp(1),
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  totalLabel: {
    fontSize: rf(15),
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  totalValue: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  paymentStatusBadge: {
    marginTop: hp(1.5),
    alignSelf: 'flex-start',
  },
  paymentStatusText: {
    fontSize: rf(14),
    fontWeight: 'bold',
  },
  payButton: {
    backgroundColor: theme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: hp(2),
    borderRadius: moderateScale(12),
    gap: moderateScale(10),
    marginTop: hp(1.5),
  },
  payButtonText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: 'bold',
  },
  completeButton: {
    backgroundColor: '#10B981',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: hp(2),
    borderRadius: moderateScale(12),
    gap: moderateScale(10),
    marginTop: hp(1.5),
  },
  invoiceButton: {
    backgroundColor: '#3B82F6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: hp(2),
    borderRadius: moderateScale(12),
    gap: moderateScale(10),
    marginTop: hp(1.5),
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: hp(10),
  },
  emptyText: {
    marginTop: hp(2),
    fontSize: rf(16),
    color: theme.colors.textLight,
  },
  headerRight: {
    width: moderateScale(24),
  },
  statusLunas: {
    color: '#10B981',
  },
  statusBelumLunas: {
    color: '#EF4444',
  },
  bottomSpacing: {
    height: hp(5),
  },
});

export default OrderDetailScreen;
