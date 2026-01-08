import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../theme';
import { useCart } from '../context/CartContext';
import { ChevronLeft, Star, Clock, Info, Minus, Plus } from 'lucide-react-native';
import { ipAddress } from '../config/api';
import CustomAlert from '../components/CustomAlert';

const { width } = Dimensions.get('window');

const ServiceDetailScreen = ({ route, navigation }: any) => {
  const { service } = route.params;
  const { addToCart } = useCart();
  const [jumlah, setJumlah] = useState(1);

  /* State for Custom Alert */
  const [alertVisible, setAlertVisible] = useState(false);

  const getImageUrl = (path: string | null) => {
    if (!path) return 'https://images.unsplash.com/photo-1572044162444-ad60f128bde2?q=80&w=500&auto=format&fit=crop';
    if (path.startsWith('http')) return path;
    return `${ipAddress}/storage/${path}`;
  };

  const formatPrice = (price: number) => {
    return `Rp ${price.toLocaleString('id-ID')}`;
  };

  const handlePesan = () => {
    addToCart({
      id: service.id,
      nama_layanan: service.nama_layanan,
      harga_per_satuan: service.harga_per_satuan,
      satuan: service.satuan,
      jumlah: jumlah,
      foto: service.foto,
    });
    
    // Show custom alert
    setAlertVisible(true);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Image Header */}
        <View style={styles.imageContainer}>
          <Image source={{ uri: getImageUrl(service.foto) }} style={styles.image} />
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <ChevronLeft size={24} color="#000" />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <View style={styles.mainInfo}>
            <Text style={styles.title}>{service.nama_layanan}</Text>
            <View style={styles.priceRow}>
              <Text style={styles.price}>{formatPrice(service.harga_per_satuan)}</Text>
              <Text style={styles.satuan}>/ {service.satuan}</Text>
            </View>
            
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Star size={18} color="#FBBF24" fill="#FBBF24" />
                <Text style={styles.statText}>4.9 (120+ Reviews)</Text>
              </View>
              <View style={styles.statItem}>
                <Clock size={18} color={theme.colors.textLight} />
                <Text style={styles.statText}>{service.estimasi_waktu || '1-3 Hari'}</Text>
              </View>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Description */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Info size={20} color={theme.colors.primary} />
              <Text style={styles.sectionTitle}>Deskripsi Layanan</Text>
            </View>
            <Text style={styles.description}>
              {service.deskripsi || 'Layanan cetak berkualitas tinggi dari DigiPrint. Kami memastikan hasil terbaik untuk kebutuhan promosi atau pribadi Anda.'}
            </Text>
            
            <View style={styles.infoGrid}>
              <View style={styles.infoBox}>
                <Text style={styles.infoLabel}>Minimal Order</Text>
                <Text style={styles.infoValue}>{service.minimal_order} {service.satuan}</Text>
              </View>
              <View style={styles.infoBox}>
                <Text style={styles.infoLabel}>Kategori</Text>
                <Text style={styles.infoValue}>Percetakan</Text>
              </View>
            </View>
          </View>

          {/* Quantity Selector */}
          <View style={styles.quantitySection}>
            <Text style={styles.quantityLabel}>Atur Jumlah Pesanan</Text>
            <View style={styles.quantityContainer}>
              <TouchableOpacity 
                style={styles.qtyBtn}
                onPress={() => setJumlah(Math.max(service.minimal_order, jumlah - 1))}
              >
                <Minus size={20} color={theme.colors.text} />
              </TouchableOpacity>
              <Text style={styles.qtyText}>{jumlah}</Text>
              <TouchableOpacity 
                style={styles.qtyBtn}
                onPress={() => setJumlah(jumlah + 1)}
              >
                <Plus size={20} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Fixed Bottom Button */}
      <View style={styles.bottomBar}>
        <View style={styles.totalInfo}>
          <Text style={styles.totalLabel}>Total Estimasi</Text>
          <Text style={styles.totalPrice}>{formatPrice(service.harga_per_satuan * jumlah)}</Text>
        </View>
        <TouchableOpacity style={styles.orderButton} onPress={handlePesan}>
          <Text style={styles.orderButtonText}>Pesan Sekarang</Text>
        </TouchableOpacity>
      </View>
      <CustomAlert
        visible={alertVisible}
        title="Berhasil Ditambahkan!"
        message="Layanan telah masuk keranjang. Lanjut belanja atau bayar sekarang?"
        type="success"
        onClose={() => setAlertVisible(false)}
        buttons={[
          {
            text: 'Lanjut Belanja',
            onPress: () => {
              setAlertVisible(false);
              navigation.navigate('Main', { screen: 'Home' });
            },
            variant: 'outline',
          },
          {
            text: 'Bayar Sekarang',
            onPress: () => {
              setAlertVisible(false);
              navigation.navigate('Main', { screen: 'Cart' });
            },
            variant: 'primary',
          },
        ]}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  imageContainer: {
    position: 'relative',
    width: width,
    height: 350,
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 20,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderRadius: 12,
    padding: 8,
    zIndex: 10,
  },
  content: {
    padding: 24,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: -30,
  },
  mainInfo: {
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 8,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 15,
  },
  price: {
    fontSize: 22,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  satuan: {
    fontSize: 16,
    color: theme.colors.textLight,
    marginLeft: 4,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 20,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statText: {
    fontSize: 14,
    color: theme.colors.text,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 20,
  },
  section: {
    marginBottom: 25,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  description: {
    fontSize: 15,
    color: theme.colors.textLight,
    lineHeight: 24,
  },
  infoGrid: {
    flexDirection: 'row',
    gap: 15,
    marginTop: 20,
  },
  infoBox: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: 15,
    padding: 15,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  infoLabel: {
    fontSize: 12,
    color: theme.colors.textLight,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  quantitySection: {
    marginBottom: 100, // Space for bottom bar
  },
  quantityLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 15,
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 15,
    padding: 8,
    alignSelf: 'flex-start',
  },
  qtyBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  qtyText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginHorizontal: 20,
    color: theme.colors.text,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    padding: 20,
    paddingBottom: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
  },
  totalInfo: {
    flex: 1,
  },
  totalLabel: {
    fontSize: 12,
    color: theme.colors.textLight,
  },
  totalPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  orderButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 25,
    paddingVertical: 15,
    borderRadius: 15,
    elevation: 5,
  },
  orderButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default ServiceDetailScreen;
