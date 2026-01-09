import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  Linking,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export default function PrivacyPolicyModal({ visible, onClose, privacyPolicyUrl }) {
  const handleOpenUrl = async (url) => {
    if (!url || typeof url !== 'string') {
      console.error('Geçersiz URL:', url);
      Alert.alert('Hata', 'Geçersiz URL adresi.');
      return;
    }

    // URL'yi düzelt - http veya https ile başlamalı
    let formattedUrl = url.trim();
    if (!formattedUrl.startsWith('http://') && !formattedUrl.startsWith('https://')) {
      formattedUrl = `https://${formattedUrl}`;
    }

    // URL formatını kontrol et
    try {
      new URL(formattedUrl);
    } catch (e) {
      console.error('Geçersiz URL formatı:', formattedUrl);
      Alert.alert('Hata', 'Geçersiz URL formatı.');
      return;
    }

    // Android'de crash'i önlemek için setTimeout kullan
    // WebBrowser kullanmıyoruz, sadece Linking kullanıyoruz
    setTimeout(async () => {
      try {
        console.log('🌐 URL açılıyor:', formattedUrl);
        
        // Android'de canOpenURL bazen false dönebilir ama yine de açılabilir
        // Bu yüzden sadece uyarı veriyoruz, engellemiyoruz
        if (Platform.OS === 'android') {
          try {
            const canOpen = await Linking.canOpenURL(formattedUrl);
            if (!canOpen) {
              console.warn('⚠️ canOpenURL false döndü ama denenecek:', formattedUrl);
            }
          } catch (canOpenError) {
            console.warn('⚠️ canOpenURL hatası (devam ediliyor):', canOpenError);
          }
        }

        // Sadece Linking.openURL kullan - en güvenli yöntem
        await Linking.openURL(formattedUrl);
        console.log('✅ URL başarıyla açıldı');
      } catch (error) {
        console.error('❌ URL açma hatası:', error);
        Alert.alert(
          'Hata',
          'URL açılamadı. Lütfen tarayıcınızı kullanarak manuel olarak açın:\n\n' + formattedUrl
        );
      }
    }, 300); // Android için daha uzun gecikme
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <LinearGradient
            colors={['#6366f1', '#4f46e5']}
            style={styles.modalHeader}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.modalTitle}>Gizlilik Politikası</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={28} color="#ffffff" />
            </TouchableOpacity>
          </LinearGradient>

          {/* Content */}
          <ScrollView 
            style={styles.modalContent} 
            contentContainerStyle={styles.modalContentContainer}
            showsVerticalScrollIndicator={true}
            bounces={true}
          >
            <View style={styles.contentSection}>
              <Text style={styles.sectionTitle}>1. Genel Bilgiler</Text>
              <Text style={styles.sectionText}>
                Arabam uygulaması olarak, kullanıcılarımızın gizliliğini korumak bizim için çok önemlidir. 
                Bu Gizlilik Politikası, uygulamamızı kullanırken topladığımız bilgileri, bu bilgileri nasıl 
                kullandığımızı ve koruduğumuzu açıklamaktadır.
              </Text>
            </View>

            <View style={styles.contentSection}>
              <Text style={styles.sectionTitle}>2. Toplanan Bilgiler</Text>
              <Text style={styles.sectionText}>
                Uygulamamız aşağıdaki bilgileri toplayabilir:
              </Text>
              <Text style={styles.bulletPoint}>• Kişisel bilgiler (ad, e-posta adresi)</Text>
              <Text style={styles.bulletPoint}>• Araç bilgileri (marka, model, plaka)</Text>
              <Text style={styles.bulletPoint}>• Masraf ve bakım kayıtları</Text>
              <Text style={styles.bulletPoint}>• Kullanım verileri ve analitik bilgiler</Text>
            </View>

            <View style={styles.contentSection}>
              <Text style={styles.sectionTitle}>3. Bilgilerin Kullanımı</Text>
              <Text style={styles.sectionText}>
                Topladığımız bilgiler şu amaçlarla kullanılır:
              </Text>
              <Text style={styles.bulletPoint}>• Uygulama hizmetlerini sağlamak ve geliştirmek</Text>
              <Text style={styles.bulletPoint}>• Kullanıcı deneyimini iyileştirmek</Text>
              <Text style={styles.bulletPoint}>• Güvenlik ve yasal yükümlülükleri yerine getirmek</Text>
              <Text style={styles.bulletPoint}>• İletişim ve destek sağlamak</Text>
            </View>

            <View style={styles.contentSection}>
              <Text style={styles.sectionTitle}>4. Veri Güvenliği</Text>
              <Text style={styles.sectionText}>
                Verilerinizin güvenliğini sağlamak için endüstri standardı güvenlik önlemleri kullanıyoruz. 
                Ancak, hiçbir internet iletimi veya elektronik depolama sistemi %100 güvenli değildir.
              </Text>
            </View>

            <View style={styles.contentSection}>
              <Text style={styles.sectionTitle}>5. Veri Paylaşımı</Text>
              <Text style={styles.sectionText}>
                Kişisel bilgilerinizi üçüncü taraflarla paylaşmıyoruz, ancak yasal yükümlülükler veya 
                güvenlik gereksinimleri durumunda paylaşım yapılabilir.
              </Text>
            </View>

            <View style={styles.contentSection}>
              <Text style={styles.sectionTitle}>6. Çerezler ve Takip Teknolojileri</Text>
              <Text style={styles.sectionText}>
                Uygulamamız, hizmetlerimizi iyileştirmek ve kullanıcı deneyimini geliştirmek için çerezler 
                ve benzeri takip teknolojileri kullanabilir.
              </Text>
            </View>

            <View style={styles.contentSection}>
              <Text style={styles.sectionTitle}>7. Haklarınız</Text>
              <Text style={styles.sectionText}>
                Kişisel verilerinizle ilgili aşağıdaki haklara sahipsiniz:
              </Text>
              <Text style={styles.bulletPoint}>• Verilerinize erişim hakkı</Text>
              <Text style={styles.bulletPoint}>• Verilerinizi düzeltme hakkı</Text>
              <Text style={styles.bulletPoint}>• Verilerinizi silme hakkı</Text>
              <Text style={styles.bulletPoint}>• Veri işlemeye itiraz etme hakkı</Text>
            </View>

            <View style={styles.contentSection}>
              <Text style={styles.sectionTitle}>8. Değişiklikler</Text>
              <Text style={styles.sectionText}>
                Bu Gizlilik Politikası zaman zaman güncellenebilir. Önemli değişikliklerde size bildirim 
                göndereceğiz.
              </Text>
            </View>

            <View style={styles.contentSection}>
              <Text style={styles.sectionTitle}>9. İletişim</Text>
              <Text style={styles.sectionText}>
                Gizlilik politikamız hakkında sorularınız varsa, lütfen bizimle iletişime geçin.
              </Text>
            </View>

            {/* Privacy Policy URL Link */}
            {privacyPolicyUrl && (
              <View style={styles.contentSection}>
                <Text style={styles.sectionTitle}>10. Detaylı Gizlilik Politikası</Text>
                <Text style={styles.sectionText}>
                  Daha detaylı bilgi için aşağıdaki linki ziyaret edebilirsiniz:
                </Text>
                <TouchableOpacity
                  style={styles.urlButton}
                  onPress={() => handleOpenUrl(privacyPolicyUrl)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="link" size={20} color="#6366f1" style={styles.urlIcon} />
                  <Text style={styles.urlText}>{privacyPolicyUrl}</Text>
                  <Ionicons name="open-outline" size={20} color="#6366f1" />
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '90%',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.25,
        shadowRadius: 12,
      },
      android: {
        elevation: 20,
      },
    }),
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
  },
  closeButton: {
    padding: 4,
  },
  modalContent: {
    flex: 1,
  },
  modalContentContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 30,
  },
  contentSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 12,
  },
  sectionText: {
    fontSize: 15,
    lineHeight: 24,
    color: '#64748b',
    marginBottom: 8,
  },
  bulletPoint: {
    fontSize: 15,
    lineHeight: 24,
    color: '#64748b',
    marginLeft: 8,
    marginBottom: 4,
  },
  urlButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  urlIcon: {
    marginRight: 8,
  },
  urlText: {
    flex: 1,
    fontSize: 14,
    color: '#6366f1',
    fontWeight: '500',
  },
});

