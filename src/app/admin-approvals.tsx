import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    Alert,
    FlatList,
    SafeAreaView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import BottomNav from '../components/BottomNav';
import { supabase } from '../lib/supabase';

interface BookingReq {
  id: string;
  room_id: string;
  user_email: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  attendees: number;
  status: string;
}

export default function AdminApprovalsScreen() {
  const { email = 'admin@company.com', name = 'ผู้ดูแลห้อง' } = useLocalSearchParams<{
    email: string;
    name: string;
  }>();

  const [requests, setRequests] = useState<BookingReq[]>([]);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    const { data, error } = await supabase
      .from('bookings')
      .select('*')
      .eq('status', 'รออนุมัติ')
      .order('booking_date', { ascending: true });
    if (!error && data) {
      setRequests(data);
    }
  };

  const handleDecision = async (id: string, decision: 'ยืนยันแล้ว' | 'ไม่อนุมัติ') => {
    const { error } = await supabase
      .from('bookings')
      .update({ status: decision })
      .eq('id', id);

    if (error) {
      Alert.alert('ดำเนินการไม่สำเร็จ', error.message);
      return;
    }

    Alert.alert('อัปเดตสำเร็จ', `เปลี่ยนสถานะคำขอเป็น "${decision}" แล้ว`);
    fetchRequests();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <View>
          <Text style={styles.brand}>MEETROOM</Text>
          <Text style={styles.screenTitle}>รายการที่รออนุมัติ</Text>
        </View>
        <Text style={styles.companyTag}>Business Company</Text>
      </View>

      <FlatList
        data={requests}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.headerRow}>
            <Text style={styles.sectionTitle}>รายการที่รออนุมัติ (ห้อง L)</Text>
            <Text style={styles.countText}>{requests.length} รายการ</Text>
          </View>
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>ไม่มีคำขอจองห้อง L ที่รออนุมัติ</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardTop}>
              <View>
                <Text style={styles.dateText}>{item.booking_date}</Text>
                <Text style={styles.roomName}>ห้อง {item.room_id}</Text>
                <Text style={styles.meta}>
                  ผู้จอง: {item.user_email} • {item.attendees} คน
                </Text>
              </View>
              <View style={styles.pendingBadge}>
                <Text style={styles.pendingText}>รออนุมัติ</Text>
              </View>
            </View>

            <View style={styles.timeStrip}>
              <Text style={styles.timeText}>
                {item.start_time} - {item.end_time}
              </Text>
            </View>

            <View style={styles.btnRow}>
              <TouchableOpacity
                style={styles.approveBtn}
                onPress={() => handleDecision(item.id, 'ยืนยันแล้ว')}
              >
                <Text style={styles.approveText}>อนุมัติ</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.rejectBtn}
                onPress={() => handleDecision(item.id, 'ไม่อนุมัติ')}
              >
                <Text style={styles.rejectText}>ไม่อนุมัติ</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      <BottomNav role="admin" active="approvals" email={email} name={name} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  brand: { fontSize: 14, fontWeight: '800', color: '#1E3A8A' },
  screenTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  companyTag: { fontSize: 11, color: '#94A3B8' },
  listContent: { padding: 14, paddingBottom: 24 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  countText: { fontSize: 11, color: '#94A3B8' },
  emptyText: { textAlign: 'center', color: '#94A3B8', marginTop: 40, fontSize: 13 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  dateText: { fontSize: 11, color: '#64748B' },
  roomName: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginTop: 2 },
  meta: { fontSize: 12, color: '#64748B', marginTop: 2 },
  pendingBadge: { backgroundColor: '#FEF3C7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  pendingText: { fontSize: 11, fontWeight: '700', color: '#B45309' },
  timeStrip: {
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  timeText: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  approveBtn: {
    flex: 1,
    backgroundColor: '#1E3A8A',
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
  },
  approveText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  rejectBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
  },
  rejectText: { color: '#334155', fontSize: 12, fontWeight: '600' },
});