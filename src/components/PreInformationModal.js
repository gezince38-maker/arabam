import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export default function PreInformationModal({ visible, onClose }) {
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
            <Text style={styles.modalTitle}>Ön Bilgilendirme</Text>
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
              <Text style={styles.sectionTitle}>Hoş Geldiniz!</Text>
              <Text style={styles.sectionText}>
                Arabam uygulamasına hoş geldiniz. Bu uygulamayı kullanmadan önce lütfen aşağıdaki 
                bilgileri dikkatlice okuyunuz.
              </Text>
            </View>

            <View style={styles.contentSection}>
              <Text style={styles.sectionTitle}>1. Uygulama Hakkında</Text>
              <Text style={styles.sectionText}>
                Arabam, araç sahiplerinin araç masraflarını, bakımlarını ve yakıt tüketimlerini 
                takip etmelerine yardımcı olan bir mobil uygulamadır. Uygulamamız sayesinde:
              </Text>
              <Text style={styles.bulletPoint}>• Araç masraflarınızı kolayca kaydedebilirsiniz</Text>
              <Text style={styles.bulletPoint}>• Bakım takiplerinizi yapabilirsiniz</Text>
              <Text style={styles.bulletPoint}>• Yakıt tüketiminizi analiz edebilirsiniz</Text>
              <Text style={styles.bulletPoint}>• Araç sağlık puanınızı takip edebilirsiniz</Text>
            </View>

            <View style={styles.contentSection}>
              <Text style={styles.sectionTitle}>2. Hesap Oluşturma</Text>
              <Text style={styles.sectionText}>
                Uygulamayı kullanmak için bir hesap oluşturmanız gerekmektedir. Hesabınızı şu 
                yöntemlerle oluşturabilirsiniz:
              </Text>
              <Text style={styles.bulletPoint}>• E-posta ve şifre ile kayıt</Text>
              <Text style={styles.bulletPoint}>• Google hesabı ile giriş</Text>
              <Text style={styles.bulletPoint}>• Apple ID ile giriş (iOS)</Text>
              <Text style={styles.bulletPoint}>• Misafir olarak giriş</Text>
            </View>

            <View style={styles.contentSection}>
              <Text style={styles.sectionTitle}>3. Veri Toplama</Text>
              <Text style={styles.sectionText}>
                Uygulamamız, hizmetlerimizi sağlamak için aşağıdaki verileri toplar:
              </Text>
              <Text style={styles.bulletPoint}>• Kişisel bilgiler (ad, e-posta)</Text>
              <Text style={styles.bulletPoint}>• Araç bilgileri (marka, model, plaka)</Text>
              <Text style={styles.bulletPoint}>• Masraf ve bakım kayıtları</Text>
              <Text style={styles.bulletPoint}>• Kullanım verileri</Text>
            </View>

            <View style={styles.contentSection}>
              <Text style={styles.sectionTitle}>4. Veri Güvenliği</Text>
              <Text style={styles.sectionText}>
                Verilerinizin güvenliği bizim için çok önemlidir. Tüm verileriniz şifrelenmiş 
                olarak saklanır ve güvenli sunucularda tutulur. Verileriniz sadece hizmetlerimizi 
                sağlamak için kullanılır.
              </Text>
            </View>

            <View style={styles.contentSection}>
              <Text style={styles.sectionTitle}>5. Kullanım Koşulları</Text>
              <Text style={styles.sectionText}>
                Uygulamayı kullanarak aşağıdaki koşulları kabul etmiş olursunuz:
              </Text>
              <Text style={styles.bulletPoint}>• Doğru ve güncel bilgiler sağlamak</Text>
              <Text style={styles.bulletPoint}>• Uygulamayı yasalara uygun şekilde kullanmak</Text>
              <Text style={styles.bulletPoint}>• Hesap güvenliğinizi korumak</Text>
              <Text style={styles.bulletPoint}>• Başkalarının haklarına saygı göstermek</Text>
            </View>

            <View style={styles.contentSection}>
              <Text style={styles.sectionTitle}>6. Hizmet Değişiklikleri</Text>
              <Text style={styles.sectionText}>
                Uygulamamızı geliştirmek için zaman zaman güncellemeler yapabiliriz. Önemli 
                değişikliklerde size bildirim göndereceğiz.
              </Text>
            </View>

            <View style={styles.contentSection}>
              <Text style={styles.sectionTitle}>7. İletişim</Text>
              <Text style={styles.sectionText}>
                Sorularınız, önerileriniz veya şikayetleriniz için bizimle iletişime geçebilirsiniz. 
                Size en kısa sürede dönüş yapacağız.
              </Text>
            </View>

            <View style={styles.contentSection}>
              <Text style={styles.sectionTitle}>8. Onay</Text>
              <Text style={styles.sectionText}>
                Uygulamayı kullanarak, bu ön bilgilendirmeyi okuduğunuzu ve anladığınızı, ayrıca 
                Gizlilik Politikamızı kabul ettiğinizi onaylamış olursunuz.
              </Text>
            </View>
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
});

