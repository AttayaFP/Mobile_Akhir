import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  TouchableOpacity,
  Linking,
} from 'react-native';
import CustomAlert from '../components/CustomAlert';
import { ArrowLeft, Download } from 'lucide-react-native';
import { theme } from '../theme';
import { useAuth } from '../context/AuthContext';
import { API_ENDPOINTS } from '../config/api';

interface InvoiceItem {
  id: number;
  jumlah: number;
  layanan: {
    nama_layanan: string;
    harga_per_satuan: number;
  };
}

interface InvoiceData {
  id: number;
  no_nota: string;
  tanggal_pesan: string;
  status_pembayaran: string;
  uang_muka: number;
  pelanggan: {
    nama_lengkap: string;
    no_telepon: string;
  };
  items: InvoiceItem[];
}

const InvoiceScreen = ({ route, navigation }: any) => {
  const { no_nota } = route.params;
  const { user, token } = useAuth();
  const [invoice, setInvoice] = useState<InvoiceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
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

  const fetchInvoiceData = useCallback(async () => {
    try {
      const response = await fetch(`${API_ENDPOINTS.PEMESANAN}?id_pelanggan=${user?.id}`, {
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();
      if (response.ok) {
        const orderItems = data.filter((item: any) => item.no_nota === no_nota);
        
        if (orderItems.length > 0) {
          const firstItem = orderItems[0];
          setInvoice({
            id: firstItem.id,
            no_nota: firstItem.no_nota,
            tanggal_pesan: firstItem.tanggal_pesan,
            status_pembayaran: firstItem.status_pembayaran,
            uang_muka: parseFloat(firstItem.uang_muka) || 0,
            pelanggan: firstItem.pelanggan || { nama_lengkap: 'Guest', no_telepon: '-' },
            items: orderItems.map((item: any) => ({
              id: item.id,
              jumlah: item.jumlah,
              layanan: item.layanan,
            })),
          });
        }
      }
    } catch (error) {
      console.error('Failed to fetch invoice:', error);
    } finally {
      setLoading(false);
    }
  }, [user?.id, token, no_nota]);

  useEffect(() => {
    fetchInvoiceData();
  }, [fetchInvoiceData]);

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

  const getPaymentBadgeStyle = (status: string) => {
    switch (status) {
      case 'Lunas':
        return { bg: '#e8f5e9', color: '#2e7d32' };
      case 'DP':
        return { bg: '#fff3e0', color: '#ef6c00' };
      default:
        return { bg: '#ffebee', color: '#c62828' };
    }
  };

  const calculateGrandTotal = () => {
    if (!invoice) return 0;
    return invoice.items.reduce((total, item) => {
      return total + (item.layanan?.harga_per_satuan || 0) * item.jumlah;
    }, 0);
  };

  const handleDownloadPDF = async () => {
    if (!invoice) return;

    try {
      setDownloading(true);

      // Membuat URL dengan token autentikasi agar browser bisa mengakses file
      // Pastikan backend Anda (Laravel) sudah diatur untuk menerima token via query string ini
      const downloadUrl = `${API_ENDPOINTS.PEMESANAN}/${invoice.id}/faktur?token=${token}`;
      
      console.log('Opening Invoice PDF in Browser:', downloadUrl);

      // Langsung panggil openURL tanpa canOpenURL karena canOpenURL sering gagal pada Android 11+
      // untuk skema http/https jika tidak dikonfigurasi di manifest.
      await Linking.openURL(downloadUrl);
    } catch (error: any) {
      console.error('Browser open error:', error);
      showAlert('Error', `Gagal membuka browser: ${error.message || 'Unknown error'}`, 'error');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Memuat faktur...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!invoice) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Faktur tidak ditemukan</Text>
        </View>
      </SafeAreaView>
    );
  }

  const grandTotal = calculateGrandTotal();
  const sisaTagihan = grandTotal - invoice.uang_muka;
  const badgeStyle = getPaymentBadgeStyle(invoice.status_pembayaran);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      <View style={styles.navHeader}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <ArrowLeft size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.navTitle}>Faktur Pembelian</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.invoiceBox}>
          <View style={styles.header}>
            <View style={styles.logoSection}>
              <Text style={styles.logoText}>
                DIGIPRIN<Text style={styles.logoPink}>.BIZ</Text>
              </Text>
            </View>
            <View style={styles.titleSection}>
              <Text style={styles.fakturTitle}>FAKTUR</Text>
              <Text style={styles.notaNumber}>#{invoice.no_nota}</Text>
            </View>
          </View>

          <View style={styles.infoSection}>
            <View style={styles.infoCol}>
              <Text style={styles.infoLabel}>PELANGGAN</Text>
              <Text style={styles.infoValue}>{invoice.pelanggan?.nama_lengkap || 'Guest'}</Text>
              <Text style={styles.infoSubValue}>{invoice.pelanggan?.no_telepon || '-'}</Text>
            </View>
            <View style={[styles.infoCol, styles.infoColRight]}>
              <Text style={styles.infoLabel}>TANGGAL PESAN</Text>
              <Text style={styles.infoValue}>{formatDate(invoice.tanggal_pesan)}</Text>
              <View style={[styles.badge, { backgroundColor: badgeStyle.bg }]}>
                <Text style={[styles.badgeText, { color: badgeStyle.color }]}>
                  {invoice.status_pembayaran === 'Lunas' ? 'Lunas' : 
                   invoice.status_pembayaran === 'DP' ? 'DP Payment' : 'Belum Lunas'}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.tableContainer}>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderText, styles.colDesc]}>Deskripsi Layanan</Text>
              <Text style={[styles.tableHeaderText, styles.colQty]}>Jumlah</Text>
              <Text style={[styles.tableHeaderText, styles.colPrice]}>Harga</Text>
              <Text style={[styles.tableHeaderText, styles.colSubtotal]}>Subtotal</Text>
            </View>
            {invoice.items.map((item, index) => {
              const subtotal = (item.layanan?.harga_per_satuan || 0) * item.jumlah;
              return (
                <View key={index} style={styles.tableRow}>
                  <Text style={[styles.tableCell, styles.colDesc]}>
                    {item.layanan?.nama_layanan || 'Unknown'}
                  </Text>
                  <Text style={[styles.tableCell, styles.colQty]}>
                    {item.jumlah}
                  </Text>
                  <Text style={[styles.tableCell, styles.colPrice]}>
                    {formatPrice(item.layanan?.harga_per_satuan || 0)}
                  </Text>
                  <Text style={[styles.tableCell, styles.colSubtotal]}>
                    {formatPrice(subtotal)}
                  </Text>
                </View>
              );
            })}
          </View>

          <View style={styles.totalSection}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total Harga</Text>
              <Text style={styles.totalValue}>{formatPrice(grandTotal)}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Uang Muka / DP</Text>
              <Text style={styles.totalValue}>{formatPrice(invoice.uang_muka)}</Text>
            </View>
            <View style={[styles.totalRow, styles.grandTotalRow]}>
              <Text style={[styles.totalLabel, styles.grandTotalLabel]}>Sisa Tagihan</Text>
              <Text style={[styles.totalValue, styles.grandTotalValue]}>
                {formatPrice(sisaTagihan)}
              </Text>
            </View>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Terima kasih telah mempercayai DIGIPRIN.BIZ</Text>
            <Text style={styles.footerSubText}>
              Dokumen ini diterbitkan secara digital dan sah tanpa tanda tangan.
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.downloadButton}
          onPress={handleDownloadPDF}
          disabled={downloading}
        >
          {downloading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Download size={20} color="#FFFFFF" />
          )}
          <Text style={styles.downloadButtonText}>
            {downloading ? 'Mengunduh...' : 'Download PDF'}
          </Text>
        </TouchableOpacity>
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
  navHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  backButton: {
    padding: 5,
  },
  navTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  placeholder: {
    width: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: theme.colors.textLight,
  },
  scrollContent: {
    padding: 15,
    paddingBottom: 30,
  },
  invoiceBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: '#f06292',
    paddingBottom: 15,
    marginBottom: 20,
  },
  logoSection: {},
  logoText: {
    fontSize: 22,
    fontWeight: '900',
    color: '#333',
  },
  logoPink: {
    color: '#f06292',
  },
  titleSection: {
    alignItems: 'flex-end',
  },
  fakturTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#f06292',
  },
  notaNumber: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  infoSection: {
    flexDirection: 'row',
    marginBottom: 25,
  },
  infoCol: {
    flex: 1,
  },
  infoColRight: {
    alignItems: 'flex-end',
  },
  infoLabel: {
    fontSize: 10,
    color: '#888',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 5,
    fontWeight: 'bold',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
  },
  infoSubValue: {
    fontSize: 12,
    color: '#555',
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    marginTop: 8,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  tableContainer: {
    marginBottom: 20,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f8f9fa',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  tableHeaderText: {
    fontSize: 10,
    color: '#555',
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  tableCell: {
    fontSize: 12,
    color: '#333',
  },
  colDesc: {
    flex: 2,
  },
  colQty: {
    flex: 1,
    textAlign: 'center',
  },
  colPrice: {
    flex: 1.2,
    textAlign: 'right',
  },
  colSubtotal: {
    flex: 1.2,
    textAlign: 'right',
  },
  totalSection: {
    alignItems: 'flex-end',
    marginTop: 10,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 220,
    marginBottom: 6,
  },
  totalLabel: {
    fontSize: 12,
    color: '#888',
    textAlign: 'right',
    paddingRight: 15,
  },
  totalValue: {
    fontSize: 13,
    fontWeight: '900',
    color: '#333',
    textAlign: 'right',
    width: 100,
  },
  grandTotalRow: {
    borderTopWidth: 2,
    borderTopColor: '#f06292',
    paddingTop: 10,
    marginTop: 8,
  },
  grandTotalLabel: {
    color: '#f06292',
    fontWeight: 'bold',
  },
  grandTotalValue: {
    color: '#f06292',
    fontSize: 15,
  },
  footer: {
    marginTop: 30,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 11,
    color: '#999',
    marginBottom: 4,
  },
  footerSubText: {
    fontSize: 10,
    color: '#bbb',
  },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f06292',
    marginTop: 20,
    paddingVertical: 15,
    borderRadius: 12,
    gap: 10,
    elevation: 3,
    shadowColor: '#f06292',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  downloadButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default InvoiceScreen;
