import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  DeviceEventEmitter,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { wp, hp, rf, moderateScale } from '../theme/responsive';
import { theme } from '../theme';
import { useAuth } from '../context/AuthContext';
import { API_ENDPOINTS } from '../config/api';
import { 
  Package, 
  Clock, 
  CheckCircle2, 
  Truck,
  AlertCircle,
  CreditCard,
} from 'lucide-react-native';
import LoadingScreen from './LoadingScreen';
import PaymentModal from '../components/PaymentModal';

interface OrderItem {
  id: number;
  no_nota: string;
  tanggal_pesan: string;
  total_harga: number;
  status_pesanan: string;
  status_pembayaran: string;
  uang_muka: number;
  metode_pembayaran: string;
  id_pelanggan: number;
  layanan: {
    nama_layanan: string;
    foto_layanan: string;
  };
  jumlah: number;
  items?: any[];
}

const OrdersScreen = ({ navigation }: any) => {
  const { user, token } = useAuth();
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);

  const fetchOrders = useCallback(async () => {
    // Validasi: pastikan user ID ada sebelum fetch
    if (!user?.id) {
      console.warn('User ID tidak ditemukan, tidak bisa fetch orders');
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      const url = `${API_ENDPOINTS.PEMESANAN}?id_pelanggan=${user.id}`;
      console.log('Fetching orders untuk pelanggan ID:', user.id);
      console.log('URL:', url);

      const response = await fetch(url, {
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();
      console.log('Response data:', data);

      if (response.ok) {
        // Validasi: pastikan order milik user dan status BUKAN 'Selesai'
        const validOrders = data.filter((order: OrderItem & { id_pelanggan: number }) => 
          order.id_pelanggan === user.id && order.status_pesanan !== 'Selesai'
        );

        console.log(`Total orders dari API: ${data.length}, Valid orders untuk user ini: ${validOrders.length}`);

        // Group orders by no_nota
        const groupedOrders = validOrders.reduce((acc: any, order: OrderItem) => {
          if (!acc[order.no_nota]) {
            acc[order.no_nota] = {
              ...order,
              total_harga: 0,
              uang_muka: parseFloat(order.uang_muka as any) || 0,
              items: []
            };
          }
          acc[order.no_nota].total_harga += (parseFloat(order.total_harga as any) || 0);
          acc[order.no_nota].items.push({
            layanan: order.layanan,
            jumlah: order.jumlah,
          });
          return acc;
        }, {});

        setOrders(Object.values(groupedOrders));
      } else {
        console.error('Response tidak OK:', response.status, data);
      }
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id, token]);

  useEffect(() => {
    fetchOrders();

    // Listen for notification events to refresh orders list live
    const subscription = DeviceEventEmitter.addListener('notificationReceived', () => {
      console.log('Notification received, refreshing orders list...');
      fetchOrders();
    });

    return () => {
      subscription.remove();
    };
  }, [fetchOrders]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders();
  };

  const calculateRemainingPayment = (order: any) => {
    return order.total_harga - (order.uang_muka || 0);
  };

  const handlePaymentPress = (order: any) => {
    setSelectedOrder(order);
    setPaymentModalVisible(true);
  };

  const handlePaymentSuccess = () => {
    setPaymentModalVisible(false);
    setSelectedOrder(null);
    fetchOrders(); // Refresh data
  };

  const formatPrice = (price: number) => {
    return `Rp ${price.toLocaleString('id-ID')}`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Pending':
        return <Clock size={18} color="#F59E0B" />;
      case 'Proses':
        return <Truck size={18} color="#3B82F6" />;
      case 'Selesai':
        return <CheckCircle2 size={18} color="#10B981" />;
      case 'Telah Sampai Tujuan':
      case 'Telah sampai tujuan':
      case 'Sampai':
      case 'sampai':
        return <Package size={18} color="#10B981" />;
      case 'Dikirim':
      case 'Diambil':
        return <Truck size={18} color="#8B5CF6" />;
      default:
        return <AlertCircle size={18} color="#6B7280" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Pending':
        return '#FEF3C7';
      case 'Proses':
        return '#DBEAFE';
      case 'Selesai':
        return '#D1FAE5';
      case 'Telah Sampai Tujuan':
      case 'Telah sampai tujuan':
      case 'Sampai':
      case 'sampai':
        return '#D1FAE5';
      case 'Dikirim':
      case 'Diambil':
        return '#EDE9FE';
      default:
        return '#F3F4F6';
    }
  };

  const getStatusTextColor = (status: string) => {
    switch (status) {
      case 'Pending':
        return '#F59E0B';
      case 'Proses':
        return '#3B82F6';
      case 'Selesai':
        return '#10B981';
      case 'Telah Sampai Tujuan':
      case 'Telah sampai tujuan':
      case 'Sampai':
      case 'sampai':
        return '#10B981';
      case 'Dikirim':
      case 'Diambil':
        return '#8B5CF6';
      default:
        return '#6B7280';
    }
  };

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case 'Lunas':
        return '#10B981';
      case 'DP':
        return '#F59E0B';
      case 'Belum Lunas':
        return '#EF4444';
      default:
        return '#6B7280';
    }
  };



  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Pesanan Saya</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />
        }
      >
        {orders.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Package size={80} color={theme.colors.border} />
            <Text style={styles.emptyTitle}>Belum Ada Pesanan</Text>
            <Text style={styles.emptySubtitle}>Yuk mulai pesan layanan percetakan favoritmu!</Text>
            <TouchableOpacity 
              style={styles.shopButton}
              onPress={() => navigation.navigate('Main', { screen: 'Home' })}
            >
              <Text style={styles.shopButtonText}>Mulai Belanja</Text>
            </TouchableOpacity>
          </View>
        ) : (
          orders.map((order: any) => (
            <TouchableOpacity 
              key={order.no_nota} 
              style={styles.orderCard}
              onPress={() => navigation.navigate('OrderDetail', { no_nota: order.no_nota })}
            >
              <View style={styles.orderHeader}>
                <View>
                  <Text style={styles.orderNumber}>#{order.no_nota}</Text>
                  <Text style={styles.orderDate}>{formatDate(order.tanggal_pesan)}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(order.status_pesanan) }]}>
                  {getStatusIcon(order.status_pesanan)}
                  <Text style={[styles.statusText, { color: getStatusTextColor(order.status_pesanan) }]}>
                    {order.status_pesanan}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.orderItems}>
                {order.items.map((item: any, index: number) => (
                  <View key={index} style={styles.itemRow}>
                    <Text style={styles.itemName}>{item.layanan.nama_layanan}</Text>
                    <Text style={styles.itemQuantity}>x{item.jumlah}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.divider} />

              <View style={styles.orderFooter}>
                <View style={styles.paymentInfo}>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Total</Text>
                    <Text style={styles.totalPrice}>{formatPrice(order.total_harga)}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Uang Muka</Text>
                    <Text style={styles.infoValue}>{formatPrice(order.uang_muka)}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Status Bayar</Text>
                    <Text style={[styles.paymentStatus, { color: getPaymentStatusColor(order.status_pembayaran) }]}>
                      {order.status_pembayaran}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Metode</Text>
                    <Text style={styles.infoValue}>{order.metode_pembayaran || 'N/A'}</Text>
                  </View>
                </View>

                {/* Payment Section - Only show if not Lunas */}
                {order.status_pembayaran !== 'Lunas' && (
                  <>
                    <View style={styles.divider} />
                    <View style={styles.paymentSection}>
                      <View style={styles.remainingPaymentRow}>
                        <Text style={styles.remainingPaymentLabel}>Sisa Pembayaran:</Text>
                        <Text style={styles.remainingPaymentAmount}>
                          {formatPrice(calculateRemainingPayment(order))}
                        </Text>
                      </View>
                      <TouchableOpacity 
                        style={styles.payButton}
                        onPress={() => handlePaymentPress(order)}
                      >
                        <CreditCard size={18} color="#FFF" />
                        <Text style={styles.payButtonText}>Bayar Sekarang</Text>
                      </TouchableOpacity>
                    </View>
                  </>
                )}
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* Payment Modal */}
      <PaymentModal
        visible={paymentModalVisible}
        onClose={() => setPaymentModalVisible(false)}
        order={selectedOrder}
        onPaymentSuccess={handlePaymentSuccess}
      />
      <LoadingScreen visible={loading} message="Memuat pesanan..." />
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
    paddingHorizontal: wp(5),
    paddingVertical: hp(2),
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerTitle: {
    fontSize: rf(20),
    fontWeight: 'bold',
    color: theme.colors.text,
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: hp(1),
    fontSize: rf(14),
    color: theme.colors.textLight,
  },
  scrollContent: {
    padding: wp(5),
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: hp(10),
  },
  emptyTitle: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: theme.colors.text,
    marginTop: hp(2.5),
  },
  emptySubtitle: {
    fontSize: rf(14),
    color: theme.colors.textLight,
    marginTop: hp(1),
    textAlign: 'center',
    paddingHorizontal: wp(10),
  },
  shopButton: {
    marginTop: hp(3),
    backgroundColor: theme.colors.primary,
    paddingHorizontal: wp(8),
    paddingVertical: hp(1.5),
    borderRadius: moderateScale(12),
  },
  shopButtonText: {
    color: '#FFFFFF',
    fontSize: rf(14),
    fontWeight: 'bold',
  },
  orderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: moderateScale(20),
    padding: moderateScale(20),
    marginBottom: hp(2),
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  orderNumber: {
    fontSize: rf(16),
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  orderDate: {
    fontSize: rf(12),
    color: theme.colors.textLight,
    marginTop: hp(0.5),
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: moderateScale(12),
    paddingVertical: moderateScale(6),
    borderRadius: moderateScale(20),
    gap: moderateScale(6),
  },
  statusText: {
    fontSize: rf(12),
    fontWeight: 'bold',
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: hp(2),
  },
  orderItems: {
    gap: hp(1),
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemName: {
    flex: 1,
    fontSize: rf(14),
    color: theme.colors.text,
  },
  itemQuantity: {
    fontSize: rf(14),
    color: theme.colors.textLight,
    fontWeight: '600',
  },
  orderFooter: {
    marginTop: 0,
  },
  paymentInfo: {
    gap: hp(1),
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: rf(13),
    color: theme.colors.textLight,
  },
  infoValue: {
    fontSize: rf(13),
    color: theme.colors.text,
    fontWeight: '600',
  },
  totalPrice: {
    fontSize: rf(16),
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  paymentStatus: {
    fontSize: rf(13),
    fontWeight: 'bold',
  },
  paymentSection: {
    marginTop: 0,
  },
  remainingPaymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(1.5),
  },
  remainingPaymentLabel: {
    fontSize: rf(14),
    fontWeight: '600',
    color: theme.colors.text,
  },
  remainingPaymentAmount: {
    fontSize: rf(16),
    fontWeight: 'bold',
    color: '#EF4444',
  },
  payButton: {
    backgroundColor: theme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: hp(1.5),
    paddingHorizontal: wp(5),
    borderRadius: moderateScale(12),
    gap: moderateScale(8),
  },
  payButtonText: {
    fontSize: rf(14),
    fontWeight: 'bold',
    color: '#FFF',
  },
});

export default OrdersScreen;
