import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { supabase } from '../lib/supabase';
import BottomNav from '../components/BottomNav';

interface Booking {
  id: string;
  room_id: string;
  user_email: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  attendees: number;
  status: string;
}

export default function MyBookingsScreen() {
  const { email = 'user@company.com', name = 'พนักงาน' } = useLocalSearchParams<{
    email: string;
    name: string;
  }>();

  const [tab, setTab] = useState<'upcoming' | 'history'>('upcoming');
  const [bookings, setBookings] = useState<Booking[]>([]);

  useEffect(() => {
    fetchMyBookings();
  }, []);

  const fetchMyBookings = async () => {
    const { data, error } = await supabase
      .from('bookings')
      .select('*')
      .eq('user_email', email)
      .order('booking_date', { ascending: false });
    if (!error && data) {
      setBookings(data);
    }
  };

  const handleCheckIn = async (item: Booking) => {
    const { error } = await supabase
      .from('bookings')
      .update({ status: 'เช็กอินแล้ว' })
      .eq('id', item.id);

    if (error) {
      Alert.alert('เช็กอินไม่สำเร็จ', error.message);
      return;
    }
    Alert.alert('เช็กอินสำเร็จ', `เข้าใช้งานห้อง ${item.room_id} เรียบร้อยแล้ว`);
    fetchMyBookings();
  };

  // R5: ผู้จองยกเลิกเองได้ ถ้าเหลือเวลาก่อนเริ่มประชุมอย่างน้อย 2 ชั่วโมง
  const canCancel = (item: Booking) => {
    const startDateTime = new Date(`${item.booking_date}T${item.start_time}:00`);
    const diffHours = (startDateTime.getTime() - Date.now()) / (1000 * 60 * 60);
    return diffHours >= 2;
  };

  const handleCancel = async (item: Booking) => {
    if (!canCancel(item)) {
      Alert.alert(
        'ยกเลิกไม่ได้ (R5)',
        'สามารถยกเลิกการจองได้เฉพาะกรณีที่เหลือเวลาก่อนเริ่มประชุมอย่างน้อย 2 ชั่วโมงเท่านั้น'
      );
      return;
    }

    const { error } = await supabase
      .from('bookings')
      .update({ status: 'ยกเลิกแล้ว' })
      .eq('id', item.id);

    if (error) {
      Alert.alert('ยกเลิกไม่สำเร็จ', error.message);
      return;
    }
    Alert.alert('ยกเลิกการจองแล้ว', `ยกเลิกการจองห้อง ${item.room_id} เรียบร้อยแล้ว`);
    fetchMyBookings();
  };

  const upcomingList = bookings.filter((b) =>
    ['ยืนยันแล้ว', 'รออนุมัติ'].includes(b.status)
  );
  const historyList = bookings.filter((b) =>
    !['ยืนยันแล้ว', 'รออนุมัติ'].includes(b.status)
  );
  const currentList = tab === 'upcoming' ? upcomingList : historyList;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <View>
          <Text style={styles.brand}>MEETROOM</Text>
          <Text style={styles.screenTitle}>การจองของฉัน</Text>
        </View>
        <Text style={styles.companyTag}>Business Company</Text>
      </View>

      <View style={styles.segRow}>
        <TouchableOpacity
          style={[styles.segBtn, tab === 'upcoming' && styles.segActive]}
          onPress={() => setTab('upcoming')}
        >
          <Text style={[styles.segText, tab === 'upcoming' && styles.segTextActive]}>
            กำลังจะมาถึง ({upcomingList.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segBtn, tab === 'history' && styles.segActive]}
          onPress={() => setTab('history')}
        >
          <Text style={[styles.segText, tab === 'history' && styles.segTextActive]}>
            ประวัติการจอง ({historyList.length})
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={currentList}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Text style={styles.emptyText}>ไม่มีรายการจองในหมวดนี้</Text>
        }
        renderItem={({ item }) => {
          const allowCancel = canCancel(item);
          return (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View>
                  <Text style={styles.dateText}>{item.booking_date}</Text>
                  <Text style={styles.roomName}>{item.room_id}</Text>
                  <Text style={styles.meta}>ผู้เข้าร่วม {item.attendees} คน</Text>
                </View>
                <View
                  style={[
                    styles.badge,
                    item.status === 'ยืนยันแล้ว' || item.status === 'เช็กอินแล้ว'
                      ? styles.badgeGreen
                      : item.status === 'รออนุมัติ'
                      ? styles.badgeAmber
                      : styles.badgeGray,
                  ]}
                >
                  <Text style={styles.badgeText}>{item.status}</Text>
                </View>
              </View>

              <View style={styles.timeStrip}>
                <Text style={styles.timeMain}>
                  {item.start_time} - {item.end_time}
                </Text>
              </View>

              {tab === 'upcoming' && (
                <View style={styles.actionRow}>
                  {item.status === 'ยืนยันแล้ว' && (
                    <TouchableOpacity
                      style={styles.checkInBtn}
                      onPress={() => handleCheckIn(item)}
                    >
                      <Text style={styles.checkInText}>เช็กอิน</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={[styles.cancelBtn, !allowCancel && styles.cancelDisabled]}
                    onPress={() => handleCancel(item)}
                  >
                    <Text
                      style={[
                        styles.cancelText,
                        !allowCancel && styles.cancelDisabledText,
                      ]}
                    >
                      {allowCancel ? 'ยกเลิกการจอง' : 'ยกเลิกไม่ได้ (<2 ชม.)'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          );
        }}
      />

      <BottomNav role="user" active="bookings" email={email} name={name} />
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
  segRow: { flexDirection: 'row', gap: 8, padding: 14, paddingBottom: 4 },
  segBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
  },
  segActive: { backgroundColor: '#1E3A8A' },
  segText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  segTextActive: { color: '#FFFFFF' },
  listContent: { padding: 14, paddingBottom: 24 },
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
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeGreen: { backgroundColor: '#DCFCE7' },
  badgeAmber: { backgroundColor: '#FEF3C7' },
  badgeGray: { backgroundColor: '#E2E8F0' },
  badgeText: { fontSize: 11, fontWeight: '700', color: '#0F172A' },
  timeStrip: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 10,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  timeMain: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  checkInBtn: {
    backgroundColor: '#1E3A8A',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  checkInText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  cancelBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  cancelDisabled: { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' },
  cancelText: { fontSize: 12, color: '#334155', fontWeight: '600' },
  cancelDisabledText: { color: '#94A3B8' },
});