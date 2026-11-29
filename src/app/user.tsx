import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  SafeAreaView,
  Alert,
  Modal,
  ScrollView,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';
import BottomNav from '../components/BottomNav';

interface Room {
  id: string;
  name: string;
  size: 'S' | 'M' | 'L';
  capacity: number;
  equipment: string;
}

const DURATION_OPTIONS = [
  { label: '30 นาที', minutes: 30 },
  { label: '1 ชม.', minutes: 60 },
  { label: '1.5 ชม.', minutes: 90 },
  { label: '2 ชม.', minutes: 120 },
  { label: '2.5 ชม.', minutes: 150 },
  { label: '3 ชม.', minutes: 180 },
  { label: '3.5 ชม.', minutes: 210 },
  { label: '4 ชม.', minutes: 240 },
];

const getTodayString = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const toMinutes = (hhmm: string) => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return -1;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return -1;
  return h * 60 + m;
};

const formatMinutes = (totalMin: number) => {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

export default function UserRoomsScreen() {
  const { email = 'user@company.com', name = 'พนักงาน' } = useLocalSearchParams<{
    email: string;
    name: string;
  }>();

  const [rooms, setRooms] = useState<Room[]>([]);
  const [searchText, setSearchText] = useState('');
  const [sizeFilter, setSizeFilter] = useState<'ALL' | 'S' | 'M' | 'L'>('ALL');

  // State สำหรับ Popup จองห้อง
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [bookingDate, setBookingDate] = useState(getTodayString());
  const [startTime, setStartTime] = useState('09:00');
  const [durationMin, setDurationMin] = useState(60);
  const [attendeesText, setAttendeesText] = useState('1');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchRooms();
  }, []);

  const fetchRooms = async () => {
    const { data, error } = await supabase.from('rooms').select('*').order('id');
    if (!error && data) {
      setRooms(data);
    }
  };

  const openBookingModal = (room: Room) => {
    setSelectedRoom(room);
    setBookingDate(getTodayString());
    setStartTime('09:00');
    setDurationMin(60);
    setAttendeesText('1');
    setModalVisible(true);
  };

  const computedEndTime = () => {
    const startMin = toMinutes(startTime);
    if (startMin < 0) return '--:--';
    const endMin = startMin + durationMin;
    if (endMin > 24 * 60) return 'เกินเวลา';
    return formatMinutes(endMin);
  };

  const handleConfirmBooking = async () => {
    if (!selectedRoom) return;

    // 1. ตรวจสอบวันที่จองล่วงหน้าไม่เกิน 14 วัน (R1)
    const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(bookingDate.trim());
    if (!dateMatch) {
      Alert.alert('รูปแบบวันที่ไม่ถูกต้อง', 'กรุณากรอกวันที่ในรูปแบบ YYYY-MM-DD เช่น 2026-12-05');
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const chosenDate = new Date(
      Number(dateMatch[1]),
      Number(dateMatch[2]) - 1,
      Number(dateMatch[3])
    );
    const diffDays = Math.round(
      (chosenDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diffDays < 0 || diffDays > 14) {
      Alert.alert(
        'วันที่จองไม่ถูกต้อง (R1)',
        'สามารถจองล่วงหน้าได้ตั้งแต่วันนี้ และไม่เกิน 14 วันเท่านั้น'
      );
      return;
    }

    // 2. ตรวจสอบเวลาเริ่มและระยะเวลา 30 นาที - 4 ชั่วโมง (R1)
    const startMin = toMinutes(startTime);
    if (startMin < 0) {
      Alert.alert('เวลาเริ่มไม่ถูกต้อง', 'กรุณากรอกเวลาในรูปแบบ HH:MM เช่น 09:00 หรือ 13:30');
      return;
    }
    if (durationMin < 30 || durationMin > 240) {
      Alert.alert('ระยะเวลาไม่ถูกต้อง (R1)', 'จองได้ครั้งละ 30 นาที ถึง 4 ชั่วโมงเท่านั้น');
      return;
    }
    const endMin = startMin + durationMin;
    if (endMin > 24 * 60) {
      Alert.alert('เวลาสิ้นสุดเกินวัน', 'กรุณาเลือกเวลาเริ่มหรือระยะเวลาใหม่ไม่ให้เกิน 24:00');
      return;
    }
    const endTime = formatMinutes(endMin);

    // 3. ตรวจสอบจำนวนผู้เข้าร่วมไม่เกินความจุห้อง (R3)
    const attendees = Number(attendeesText);
    if (Number.isNaN(attendees) || attendees < 1) {
      Alert.alert('จำนวนผู้เข้าร่วมไม่ถูกต้อง', 'กรุณาระบุจำนวนผู้เข้าร่วมอย่างน้อย 1 คน');
      return;
    }
    if (attendees > selectedRoom.capacity) {
      Alert.alert(
        'จำนวนคนเกินความจุห้อง (R3)',
        `ห้อง ${selectedRoom.name} จุได้สูงสุด ${selectedRoom.capacity} คน`
      );
      return;
    }

    setSubmitting(true);

    // 4. ตรวจสอบสิทธิ์ No-show 3 ครั้งใน 30 วัน (R6)
    const { data: userRow } = await supabase
      .from('users')
      .select('no_show_count')
      .eq('email', email)
      .single();

    if ((userRow?.no_show_count ?? 0) >= 3) {
      setSubmitting(false);
      Alert.alert(
        'ถูกระงับสิทธิ์การจองชั่วคราว (R6)',
        'คุณไม่มาใช้ห้องครบ 3 ครั้งใน 30 วันล่าสุด จึงไม่สามารถจองห้องใหม่ได้'
      );
      return;
    }

    // 5. ตรวจสอบเวลาทับซ้อนในห้องเดียวกัน (R2)
    const { data: existingBookings, error: checkError } = await supabase
      .from('bookings')
      .select('start_time, end_time, status')
      .eq('room_id', selectedRoom.id)
      .eq('booking_date', bookingDate.trim())
      .in('status', ['ยืนยันแล้ว', 'รออนุมัติ']);

    if (checkError) {
      setSubmitting(false);
      Alert.alert('ตรวจสอบข้อมูลไม่สำเร็จ', checkError.message);
      return;
    }

    const isOverlap = (existingBookings || []).some((b) => {
      const bStart = toMinutes(b.start_time);
      const bEnd = toMinutes(b.end_time);
      return startMin < bEnd && endMin > bStart;
    });

    if (isOverlap) {
      setSubmitting(false);
      Alert.alert(
        'ช่วงเวลาจองทับซ้อน (R2)',
        `ห้อง ${selectedRoom.name} มีการจองในช่วงเวลา ${startTime} - ${endTime} แล้ว กรุณาเลือกเวลาอื่น`
      );
      return;
    }

    // 6. บันทึกการจอง: ห้อง S/M ยืนยันทันที, ห้อง L ส่งให้ Admin อนุมัติ (R4)
    const status = selectedRoom.size === 'L' ? 'รออนุมัติ' : 'ยืนยันแล้ว';

    const { error: insertError } = await supabase.from('bookings').insert({
      room_id: selectedRoom.id,
      user_email: email,
      booking_date: bookingDate.trim(),
      start_time: startTime.trim(),
      end_time: endTime,
      attendees,
      status,
    });

    setSubmitting(false);

    if (insertError) {
      Alert.alert('จองห้องไม่สำเร็จ', insertError.message);
      return;
    }

    setModalVisible(false);
    Alert.alert(
      selectedRoom.size === 'L' ? 'ส่งคำขอให้ Admin แล้ว (รออนุมัติ)' : 'จองห้องสำเร็จ',
      selectedRoom.size === 'L'
        ? `ส่งข้อมูลห้อง ${selectedRoom.name}\nวันที่ ${bookingDate} เวลา ${startTime} - ${endTime}\nจำนวน ${attendees} คน ให้ผู้ดูแลอนุมัติเรียบร้อยแล้ว`
        : `ยืนยันการจองห้อง ${selectedRoom.name}\nวันที่ ${bookingDate} เวลา ${startTime} - ${endTime}\nจำนวน ${attendees} คน เรียบร้อยแล้ว`
    );
  };

  const filteredRooms = rooms.filter((r) => {
    const matchText =
      r.name.toLowerCase().includes(searchText.toLowerCase()) ||
      r.id.toLowerCase().includes(searchText.toLowerCase()) ||
      (r.equipment || '').toLowerCase().includes(searchText.toLowerCase());
    const matchSize = sizeFilter === 'ALL' || r.size === sizeFilter;
    return matchText && matchSize;
  });

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <View>
          <Text style={styles.brand}>MEETROOM</Text>
          <Text style={styles.screenTitle}>ค้นหาห้องประชุม</Text>
        </View>
        <Text style={styles.companyTag}>Business Company</Text>
      </View>

      <FlatList
        data={filteredRooms}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.filterBox}>
            <View style={styles.searchInputWrap}>
              <Ionicons name="search" size={16} color="#94A3B8" />
              <TextInput
                style={styles.searchInput}
                value={searchText}
                onChangeText={setSearchText}
                placeholder="ค้นหาชื่อห้อง รหัสห้อง หรืออุปกรณ์"
                placeholderTextColor="#94A3B8"
              />
            </View>

            <View style={styles.chipRow}>
              {(['ALL', 'S', 'M', 'L'] as const).map((sz) => (
                <TouchableOpacity
                  key={sz}
                  style={[styles.sizeChip, sizeFilter === sz && styles.sizeChipActive]}
                  onPress={() => setSizeFilter(sz)}
                >
                  <Text
                    style={[
                      styles.sizeChipText,
                      sizeFilter === sz && styles.sizeChipTextActive,
                    ]}
                  >
                    {sz === 'ALL' ? 'ทุกขนาด' : `ขนาด ${sz}`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>รายการห้องประชุม</Text>
              <Text style={styles.countText}>พบ {filteredRooms.length} ห้อง</Text>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.roomCard}>
            <View style={styles.cardTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.roomTitle}>{item.name}</Text>
                <Text style={styles.roomSub}>
                  ขนาด {item.size} • จุได้สูงสุด {item.capacity} คน
                </Text>
                <Text style={styles.roomEquip}>อุปกรณ์: {item.equipment || '-'}</Text>
              </View>
              <View
                style={[
                  styles.statusBadge,
                  item.size === 'L' ? styles.badgePending : styles.badgeAvail,
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    item.size === 'L' ? styles.textPending : styles.textAvail,
                  ]}
                >
                  {item.size === 'L' ? 'ต้องอนุมัติ' : 'ยืนยันทันที'}
                </Text>
              </View>
            </View>

            <View style={styles.cardBottom}>
              <Text style={styles.slotText}>จองล่วงหน้าสูงสุด 14 วัน</Text>
              <TouchableOpacity
                style={styles.bookBtn}
                onPress={() => openBookingModal(item)}
              >
                <Text style={styles.bookBtnText}>จองห้อง</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      {/* Popup จองห้องประชุม */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalTitle}>จอง{selectedRoom?.name}</Text>
                  <Text style={styles.modalSub}>
                    ขนาด {selectedRoom?.size} • จุได้สูงสุด {selectedRoom?.capacity} คน
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Ionicons name="close" size={24} color="#64748B" />
                </TouchableOpacity>
              </View>

              {selectedRoom?.size === 'L' && (
                <View style={styles.noticeBox}>
                  <Text style={styles.noticeText}>
                    ห้องขนาด L ระบบจะส่งข้อมูลทั้งหมดไปยัง Admin เพื่อพิจารณาอนุมัติก่อนใช้งาน
                  </Text>
                </View>
              )}

              <Text style={styles.inputLabel}>วันที่ต้องการจอง (ล่วงหน้าไม่เกิน 14 วัน)</Text>
              <TextInput
                style={styles.modalInput}
                value={bookingDate}
                onChangeText={setBookingDate}
                placeholder="YYYY-MM-DD เช่น 2026-12-05"
                placeholderTextColor="#94A3B8"
              />

              <Text style={styles.inputLabel}>เวลาเริ่มประชุม (รูปแบบ HH:MM)</Text>
              <TextInput
                style={styles.modalInput}
                value={startTime}
                onChangeText={setStartTime}
                placeholder="เช่น 09:00 หรือ 13:30"
                placeholderTextColor="#94A3B8"
              />

              <Text style={styles.inputLabel}>
                ระยะเวลาที่ใช้ประชุม (30 นาที - 4 ชั่วโมง)
              </Text>
              <View style={styles.durationWrap}>
                {DURATION_OPTIONS.map((opt) => (
                  <TouchableOpacity
                    key={opt.minutes}
                    style={[
                      styles.durChip,
                      durationMin === opt.minutes && styles.durChipActive,
                    ]}
                    onPress={() => setDurationMin(opt.minutes)}
                  >
                    <Text
                      style={[
                        styles.durChipText,
                        durationMin === opt.minutes && styles.durChipTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.summaryStrip}>
                <Text style={styles.summaryText}>
                  ช่วงเวลาที่เลือก: {startTime} - {computedEndTime()}
                </Text>
              </View>

              <Text style={styles.inputLabel}>
                จำนวนผู้เข้าร่วม (ไม่เกิน {selectedRoom?.capacity} คน)
              </Text>
              <TextInput
                style={styles.modalInput}
                value={attendeesText}
                onChangeText={setAttendeesText}
                keyboardType="number-pad"
                placeholder={`1 - ${selectedRoom?.capacity}`}
                placeholderTextColor="#94A3B8"
              />

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.cancelModalBtn}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.cancelModalText}>ยกเลิก</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.confirmModalBtn}
                  onPress={handleConfirmBooking}
                  disabled={submitting}
                >
                  <Text style={styles.confirmModalText}>
                    {submitting
                      ? 'กำลังบันทึก...'
                      : selectedRoom?.size === 'L'
                      ? 'ส่งคำขออนุมัติ'
                      : 'ยืนยันการจอง'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <BottomNav role="user" active="rooms" email={email} name={name} />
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
  filterBox: { marginBottom: 8 },
  searchInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    marginBottom: 10,
  },
  searchInput: { flex: 1, fontSize: 13, color: '#0F172A' },
  chipRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 12 },
  sizeChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sizeChipActive: { backgroundColor: '#1E3A8A', borderColor: '#1E3A8A' },
  sizeChipText: { fontSize: 12, color: '#475569', fontWeight: '600' },
  sizeChipTextActive: { color: '#FFFFFF' },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  countText: { fontSize: 11, color: '#94A3B8' },
  roomCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  roomTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  roomSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
  roomEquip: { fontSize: 11, color: '#94A3B8', marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeAvail: { backgroundColor: '#DCFCE7' },
  badgePending: { backgroundColor: '#FEF3C7' },
  statusText: { fontSize: 11, fontWeight: '700' },
  textAvail: { color: '#15803D' },
  textPending: { color: '#B45309' },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  slotText: { fontSize: 12, color: '#64748B' },
  bookBtn: {
    backgroundColor: '#1E3A8A',
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 8,
  },
  bookBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },

  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  modalSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
  noticeBox: {
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  noticeText: { fontSize: 12, color: '#92400E', lineHeight: 17 },
  inputLabel: { fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 6, marginTop: 6 },
  modalInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
    marginBottom: 6,
  },
  durationWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  durChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  durChipActive: { backgroundColor: '#1E3A8A', borderColor: '#1E3A8A' },
  durChipText: { fontSize: 12, color: '#334155', fontWeight: '600' },
  durChipTextActive: { color: '#FFFFFF' },
  summaryStrip: {
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  summaryText: { fontSize: 13, fontWeight: '700', color: '#1E3A8A' },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  cancelModalBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  cancelModalText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  confirmModalBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 8,
    backgroundColor: '#1E3A8A',
    alignItems: 'center',
  },
  confirmModalText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
});