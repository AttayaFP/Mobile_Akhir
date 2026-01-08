import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  Image,
  FlatList,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import CustomAlert from '../components/CustomAlert';
import { SafeAreaView } from 'react-native-safe-area-context';
import { wp, hp, rf, moderateScale } from '../theme/responsive';
import { theme } from '../theme';
import { useCart } from '../context/CartContext';
import { ShoppingCart, Minus, Plus, ShoppingBag } from 'lucide-react-native';
import { ipAddress } from '../config/api';

const CartScreen = ({ navigation }: any) => {
  const { cartItems, removeFromCart, updateQuantity } = useCart();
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

  const getImageUrl = (path: string | null) => {
    if (!path) return 'https://images.unsplash.com/photo-1572044162444-ad60f128bde2?q=80&w=500&auto=format&fit=crop';
    if (path.startsWith('http')) return path;
    return `${ipAddress}/storage/${path}`;
  };

  const formatPrice = (price: number) => {
    return `Rp ${price.toLocaleString('id-ID')}`;
  };

  const handleCheckout = () => {
    if (cartItems.length === 0) {
      showAlert('Keranjang Kosong', 'Silakan pilih layanan terlebih dahulu.', 'info');
      return;
    }
    navigation.navigate('Checkout');
  };

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.cartItem}>
      <Image source={{ uri: getImageUrl(item.foto) }} style={styles.itemImage} />
      <View style={styles.itemInfo}>
        <Text style={styles.itemName} numberOfLines={1}>{item.nama_layanan}</Text>
        <Text style={styles.itemPrice}>{formatPrice(item.harga_per_satuan)}</Text>
      </View>
      <View style={styles.quantityContainer}>
        <TouchableOpacity 
          onPress={() => item.jumlah > 1 ? updateQuantity(item.id, -1) : removeFromCart(item.id)} 
          style={styles.qtyButton}
        >
          <Minus size={18} color="#000" />
        </TouchableOpacity>
        <View style={styles.qtyBox}>
          <Text style={styles.qtyText}>{item.jumlah}</Text>
        </View>
        <TouchableOpacity 
          onPress={() => updateQuantity(item.id, 1)} 
          style={styles.qtyButton}
        >
          <Plus size={18} color="#000" />
        </TouchableOpacity>
      </View>
    </View>
  );

  const totalPrice = cartItems.reduce((acc, item) => acc + item.harga_per_satuan * item.jumlah, 0);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      {/* Header */}
      <View style={styles.header}>
        <ShoppingCart size={24} color={theme.colors.primary} style={styles.headerIcon} />
        <Text style={styles.headerTitle}>Keranjang ({cartItems.length} Item)</Text>
      </View>

      <FlatList
        data={cartItems}
        renderItem={renderItem}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={[
          styles.listContent,
          cartItems.length === 0 && styles.listEmptyContent
        ]}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <ShoppingBag size={120} color="#000" strokeWidth={1.5} />
            <Text style={styles.emptyTitle}>Keranjang Kosong</Text>
            <Text style={styles.emptySubtitle}>Yuk Belanja dan temukan produk favoritmu!</Text>
            <TouchableOpacity 
              style={styles.shopButton}
              onPress={() => navigation.navigate('Home')}
            >
              <Text style={styles.shopButtonText}>Mulai Belanja</Text>
            </TouchableOpacity>
          </View>
        }
      />

      {cartItems.length > 0 && (
        <View style={styles.footer}>
          <View style={styles.footerLeft}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalPriceValue}>{formatPrice(totalPrice)}</Text>
          </View>
          <TouchableOpacity 
            style={styles.checkoutButton} 
            onPress={handleCheckout}
          >
            <Text style={styles.checkoutButtonText}>Checkout</Text>
          </TouchableOpacity>
        </View>
      )}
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
    backgroundColor: '#F7F9FC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingHorizontal: wp(5),
    paddingVertical: hp(2.5),
  },
  headerIcon: {
    marginRight: moderateScale(10),
  },
  headerTitle: {
    fontSize: rf(16),
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  listContent: {
    padding: wp(5),
    paddingBottom: hp(20),
  },
  listEmptyContent: {
    flex: 1,
    justifyContent: 'center',
  },
  cartItem: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: moderateScale(20),
    padding: moderateScale(15),
    marginBottom: hp(2),
    alignItems: 'center',
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  itemImage: {
    width: moderateScale(60),
    height: moderateScale(60),
    borderRadius: moderateScale(10),
    backgroundColor: '#F3F4F6',
  },
  itemInfo: {
    flex: 1,
    marginLeft: moderateScale(15),
  },
  itemName: {
    fontSize: rf(14),
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: moderateScale(4),
  },
  itemPrice: {
    fontSize: rf(14),
    color: '#000',
    fontWeight: '600',
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  qtyButton: {
    padding: moderateScale(5),
  },
  qtyBox: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: moderateScale(12),
    paddingVertical: moderateScale(4),
    borderRadius: moderateScale(5),
    marginHorizontal: moderateScale(8),
  },
  qtyText: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#000',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: wp(10),
  },
  emptyTitle: {
    marginTop: hp(2.5),
    fontSize: rf(18),
    fontWeight: 'bold',
    color: '#000',
  },
  emptySubtitle: {
    marginTop: hp(1),
    fontSize: rf(14),
    color: '#666',
    textAlign: 'center',
    marginBottom: hp(3),
  },
  shopButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: wp(8),
    paddingVertical: hp(1.5),
    borderRadius: moderateScale(8),
    elevation: 2,
  },
  shopButtonText: {
    color: '#FFFFFF',
    fontSize: rf(14),
    fontWeight: '600',
  },
  footer: {
    position: 'absolute',
    bottom: hp(7),
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: wp(6),
    paddingVertical: hp(2),
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    borderTopLeftRadius: moderateScale(25),
    borderTopRightRadius: moderateScale(25),
    elevation: 10,
  },
  footerLeft: {
    flex: 1,
  },
  totalLabel: {
    fontSize: rf(12),
    color: theme.colors.textLight,
    marginBottom: moderateScale(2),
  },
  totalPriceValue: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: '#000',
  },
  checkoutButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: wp(8),
    paddingVertical: hp(1.5),
    borderRadius: moderateScale(12),
    elevation: 3,
  },
  checkoutButtonText: {
    color: '#FFFFFF',
    fontSize: rf(15),
    fontWeight: 'bold',
  },
});

export default CartScreen;
