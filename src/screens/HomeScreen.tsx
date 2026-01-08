import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Image,
  TextInput,
  ScrollView,
  TouchableOpacity,
  FlatList,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../theme';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { Search, ShoppingCart, Star } from 'lucide-react-native';
import { ipAddress, API_ENDPOINTS } from '../config/api';
import CustomAlert from '../components/CustomAlert';
import LoadingScreen from './LoadingScreen';

import { wp, hp, rf, moderateScale, SCREEN_DIMENSIONS } from '../theme/responsive';

const { width } = SCREEN_DIMENSIONS;

const CATEGORIES = [
  { id: '1', name: 'Semua' },
  { id: '2', name: 'Brosur' },
  { id: '3', name: 'Spanduk' },
  { id: '4', name: 'Banner' },
];

interface Layanan {
  id: number;
  nama_layanan: string;
  satuan: string;
  harga_per_satuan: number;
  deskripsi: string | null;
  minimal_order: number;
  estimasi_waktu: string | null;
  foto: string | null;
}

const HomeScreen = ({ navigation }: any) => {
  const { user, token } = useAuth();
  const { addToCart } = useCart();
  const [activeCategory, setActiveCategory] = useState('1');
  const [layananList, setLayananList] = useState<Layanan[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchLayanan = useCallback(async () => {
    try {
      const response = await fetch(API_ENDPOINTS.LAYANAN, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      const result = await response.json();
      if (response.ok) {
        setLayananList(result);
      } else {
        console.error('Failed to fetch layanan:', result.message);
      }
    } catch (error) {
      console.error('Fetch Layanan Error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    fetchLayanan();
  }, [fetchLayanan]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchLayanan();
  };

  const getImageUrl = (path: string | null) => {
    if (!path) return 'https://images.unsplash.com/photo-1572044162444-ad60f128bde2?q=80&w=500&auto=format&fit=crop';
    if (path.startsWith('http')) return path;
    return `${ipAddress}/storage/${path}`;
  };

  const formatPrice = (price: number | string) => {
    const numPrice = typeof price === 'string' ? parseFloat(price) : price;
    return `Rp ${numPrice.toLocaleString('id-ID')}`;
  };

  /* Custom Alert State */
  const [alertVisible, setAlertVisible] = useState(false);

  const filteredList = useMemo(() => {
    let result = layananList;

    // Filter by Category
    if (activeCategory !== '1') {
      const categoryName = CATEGORIES.find(c => c.id === activeCategory)?.name.toLowerCase();
      result = result.filter(item => 
        item.nama_layanan.toLowerCase().includes(categoryName || '')
      );
    }

    // Filter by Search Query
    if (searchQuery.trim() !== '') {
      const query = searchQuery.toLowerCase();
      result = result.filter(item => 
        item.nama_layanan.toLowerCase().includes(query) ||
        (item.deskripsi && item.deskripsi.toLowerCase().includes(query))
      );
    }

    return result;
  }, [activeCategory, layananList, searchQuery]);

  const handlePesan = (item: Layanan) => {
    addToCart({
      id: item.id,
      nama_layanan: item.nama_layanan,
      harga_per_satuan: item.harga_per_satuan,
      satuan: item.satuan,
      jumlah: item.minimal_order || 1,
      foto: item.foto,
    });
    setAlertVisible(true);
  };

  const renderProduct = ({ item }: { item: Layanan }) => (
    <TouchableOpacity 
      style={styles.productCard}
      onPress={() => navigation.navigate('ServiceDetail', { service: item })}
    >
      <Image 
        source={{ uri: getImageUrl(item.foto) }} 
        style={styles.productImage} 
      />
      <View style={styles.productInfo}>
        <Text style={styles.productName} numberOfLines={1}>{item.nama_layanan}</Text>
        <Text style={styles.productPrice}>{formatPrice(item.harga_per_satuan)} / {item.satuan}</Text>
        <View style={styles.productFooter}>
          <View style={styles.ratingContainer}>
            <Star size={moderateScale(14)} color="#FBBF24" fill="#FBBF24" />
            <Text style={styles.ratingText}>4.9</Text> 
          </View>
          <Text style={styles.soldText}>{item.estimasi_waktu || '1-3 hari'}</Text>
        </View>
        <TouchableOpacity 
          style={styles.addButton}
          onPress={() => handlePesan(item)}
        >
          <Text style={styles.addButtonText}>Pesan</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.userInfo}>
          <Image 
            source={{ uri: user?.foto ? getImageUrl(user.foto) : 'https://ui-avatars.com/api/?name=' + (user?.nama_lengkap || 'User') }} 
            style={styles.avatar} 
          />
          <View>
            <Text style={styles.greeting}>Hello!</Text>
            <Text style={styles.subGreeting}>Selamat Berbelanja</Text>
          </View>
        </View>
        <TouchableOpacity 
          style={styles.cartButton}
          onPress={() => navigation.navigate('Cart')}
        >
          <ShoppingCart size={moderateScale(24)} color={theme.colors.text} />
          <View style={styles.cartBadge}>
            <Text style={styles.cartBadgeText}>2</Text>
          </View>
        </TouchableOpacity>
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />
        }
      >
        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <Search size={moderateScale(20)} color={theme.colors.textLight} style={styles.searchIcon} />
          <TextInput 
            style={styles.searchInput}
            placeholder="Cari Produk Cetak & Desain"
            placeholderTextColor={theme.colors.textLight}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* Banner */}
        <View style={styles.bannerContainer}>
          <View style={styles.banner}>
            <View style={styles.bannerContent}>
              <Text style={styles.bannerTitle}>DISKON SPESIAL{"\n"}DIGIPRINT!</Text>
              <Text style={styles.bannerSub}>Cetak hemat, kualitas premium{"\n"}hanya di DigiPrint</Text>
              <TouchableOpacity style={styles.promoButton}>
                <Text style={styles.promoButtonText}>Cek Promo</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.bannerCircle} />
          </View>
        </View>

        {/* Categories */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Kategori</Text>
        </View>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          contentContainerStyle={styles.categoriesList}
        >
          {CATEGORIES.map((cat) => (
            <TouchableOpacity 
              key={cat.id}
              onPress={() => setActiveCategory(cat.id)}
              style={[
                styles.categoryItem,
                activeCategory === cat.id && styles.categoryItemActive
              ]}
            >
              <Text style={[
                styles.categoryText,
                activeCategory === cat.id && styles.categoryTextActive
              ]}>
                {cat.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Products Grid */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Layanan Unggulan</Text>
        </View>

        {!loading && (
          <View style={styles.productsGrid}>
            <FlatList
              data={filteredList}
              renderItem={renderProduct}
              keyExtractor={(item) => item.id.toString()}
              numColumns={2}
              scrollEnabled={false}
              columnWrapperStyle={styles.productRow}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>Belum ada layanan yang tersedia untuk kategori ini.</Text>
                </View>
              }
            />
          </View>
        )}
        
        <LoadingScreen visible={loading} message="Memuat layanan..." />
      </ScrollView>
      <CustomAlert
        visible={alertVisible}
        title="Berhasil Ditambahkan!"
        message="Item telah masuk keranjang. Lanjut belanja atau bayar?"
        type="success"
        onClose={() => setAlertVisible(false)}
        buttons={[
          {
            text: 'Lanjut',
            onPress: () => setAlertVisible(false),
            variant: 'outline',
          },
          {
            text: 'Bayar',
            onPress: () => {
              setAlertVisible(false);
              navigation.navigate('Cart');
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: wp(5),
    paddingVertical: hp(1.5),
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: moderateScale(45),
    height: moderateScale(45),
    borderRadius: moderateScale(22.5),
    marginRight: moderateScale(12),
    backgroundColor: theme.colors.border,
  },
  greeting: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  subGreeting: {
    fontSize: rf(12),
    color: theme.colors.textLight,
  },
  cartButton: {
    position: 'relative',
    padding: moderateScale(8),
  },
  cartBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: theme.colors.primary,
    borderRadius: moderateScale(10),
    width: moderateScale(18),
    height: moderateScale(18),
    justifyContent: 'center',
    alignItems: 'center',
  },
  cartBadgeText: {
    color: '#FFFFFF',
    fontSize: rf(10),
    fontWeight: 'bold',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    marginHorizontal: wp(5),
    borderRadius: moderateScale(15),
    paddingHorizontal: moderateScale(15),
    marginBottom: hp(2.5),
  },
  searchIcon: {
    marginRight: moderateScale(10),
  },
  searchInput: {
    flex: 1,
    height: hp(6),
    fontSize: rf(14),
    color: theme.colors.text,
  },
  bannerContainer: {
    paddingHorizontal: wp(5),
    marginBottom: hp(3),
  },
  banner: {
    backgroundColor: '#9333EA', 
    borderRadius: moderateScale(25),
    padding: moderateScale(20),
    height: hp(20),
    minHeight: 140,
    overflow: 'hidden',
    position: 'relative',
  },
  bannerCircle: {
    position: 'absolute',
    right: -moderateScale(20),
    top: -moderateScale(20),
    width: moderateScale(120),
    height: moderateScale(120),
    borderRadius: moderateScale(60),
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  bannerContent: {
    flex: 1,
    zIndex: 1,
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: rf(20),
    fontWeight: 'bold',
    marginBottom: moderateScale(8),
  },
  bannerSub: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: rf(12),
    marginBottom: hp(1.5),
  },
  promoButton: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: moderateScale(15),
    paddingVertical: moderateScale(8),
    borderRadius: moderateScale(20),
    alignSelf: 'flex-start',
  },
  promoButtonText: {
    color: '#9333EA',
    fontSize: rf(12),
    fontWeight: 'bold',
  },
  sectionHeader: {
    paddingHorizontal: wp(5),
    marginBottom: hp(1.5),
    marginTop: hp(1),
  },
  sectionTitle: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  categoriesList: {
    paddingHorizontal: wp(5),
    paddingBottom: hp(2),
  },
  categoryItem: {
    paddingHorizontal: moderateScale(20),
    paddingVertical: moderateScale(10),
    borderRadius: moderateScale(20),
    backgroundColor: '#F3F4F6',
    marginRight: moderateScale(10),
    borderWidth: 1,
    borderColor: 'transparent',
  },
  categoryItemActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  categoryText: {
    fontSize: rf(14),
    color: theme.colors.textLight,
    fontWeight: '500',
  },
  categoryTextActive: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  productsGrid: {
    paddingHorizontal: wp(4),
    paddingBottom: hp(2),
  },
  productRow: {
    justifyContent: 'space-between',
    paddingHorizontal: wp(1),
  },
  productCard: {
    width: (width - wp(15)) / 2,
    backgroundColor: '#FFFFFF',
    borderRadius: moderateScale(20),
    marginBottom: hp(2.5),
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    overflow: 'hidden',
  },
  productImage: {
    width: '100%',
    height: hp(16),
    minHeight: 120,
    resizeMode: 'cover',
  },
  productInfo: {
    padding: moderateScale(12),
  },
  productName: {
    fontSize: rf(14),
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: moderateScale(4),
  },
  productPrice: {
    fontSize: rf(12),
    fontWeight: 'bold',
    color: theme.colors.primary,
    marginBottom: moderateScale(8),
  },
  productFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: moderateScale(12),
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: rf(12),
    color: theme.colors.text,
    marginLeft: moderateScale(4),
    fontWeight: '600',
  },
  soldText: {
    fontSize: rf(10),
    color: theme.colors.textLight,
  },
  addButton: {
    backgroundColor: theme.colors.primary,
    paddingVertical: moderateScale(8),
    borderRadius: moderateScale(12),
    alignItems: 'center',
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: rf(12),
    fontWeight: 'bold',
  },
  loadingContainer: {
    padding: moderateScale(50),
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: moderateScale(10),
    color: theme.colors.textLight,
    fontSize: rf(14),
  },
  emptyContainer: {
    padding: moderateScale(40),
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: theme.colors.textLight,
    fontSize: rf(14),
    textAlign: 'center',
  },
});

export default HomeScreen;
