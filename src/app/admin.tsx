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
// หากวางไฟล์ใน src/app/admin/rooms.tsx ให้แก้ ../ เป็น ../../ ทั้ง 2 บรรทัดนี้
import { supabase } from '../lib/supabase';
import BottomNav from '../components/BottomNav';

interface Room {
  id: string;
  name: string;
  size: 'S' | 'M' | 'L';
  capacity: number;
  equipment: string;
}

export default function AdminRoomsScreen() {
  const { email = 'admin@company.com', name = 'ผู้ดูแลระบบ' } = useLocalSearchParams<{
    email: string;
    name: string;
  }>();

  const [rooms, setRooms] = useState<Room[]>([]);
  const [searchText, setSearchText] = useState('');

  // State สำหรับ Popup (ใช้ร่วมกันทั้ง เพิ่ม และ แก้ไข)
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [roomId, setRoomId] = useState('');
  const [roomName, setRoomName] = useState('');
  const [roomSize, setRoomSize] = useState<'S' | 'M' | 'L'>('S');
  const [roomCapacity, setRoomCapacity] = useState('');
  const [roomEquipment, setRoomEquipment] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchRooms();
  }, []);

  const fetchRooms = async () => {
    const { data, error } = await supabase.from('rooms').select('*').order('id');
    if (!error && data) {
      setRooms(data);
    }
  };

  // เปิด Popup โหมด "เพิ่มห้องประชุมใหม่"
  const openAddModal = () => {
    setModalMode('add');
    setRoomId('');
    setRoomName('');
    setRoomSize('S');
    setRoomCapacity('');
    setRoomEquipment('');
    setModalVisible(true);
  };

  // เปิด Popup โหมด "แก้ไขห้องประชุม"
  const openEditModal = (room: Room) => {
    setModalMode('edit');
    setRoomId(room.id);
    setRoomName(room.name);
    setRoomSize(room.size);
    setRoomCapacity(String(room.capacity));
    setRoomEquipment(room.equipment || '');
    setModalVisible(true);
  };

  // ลบห้องประชุม (มี Alert ยืนยันก่อนลบ)
  const handleDeleteRoom = (room: Room) => {
    Alert.alert(
      'ยืนยันการลบห้องประชุม',
      `คุณต้องการลบ "${room.name}" (${room.id}) ใช่หรือไม่?\nการกระทำนี้ไม่สามารถย้อนกลับได้`,
      [
        { text: 'ยกเลิก', style: 'cancel' },
        {
          text: 'ลบห้องประชุม',
          style: 'destructive',
          onPress: async () => {
            const { error } = await supabase.from('rooms').delete().eq('id', room.id);
            if (error) {
              Alert.alert('ลบไม่สำเร็จ', error.message);
              return;
            }
            Alert.alert('สำเร็จ', `ลบห้องประชุม ${room.name} เรียบร้อยแล้ว`);
            fetchRooms();
          },
        },
      ]
    );
  };

  // บันทึกข้อมูล (แยก Insert / Update ตามโหมด)
  const handleSave = async () => {
    const trimmedId = roomId.trim();
    const trimmedName = roomName.trim();
    const parsedCapacity = Number(roomCapacity);

    if (modalMode === 'add' && !trimmedId) {
      Alert.alert('ข้อมูลไม่ครบ', 'กรุณากรอกรหัสห้องประชุม (เช่น R01)');
      return;
    }

    if (!trimmedName) {
      Alert.alert('ข้อมูลไม่ครบ', 'กรุณากรอกชื่อห้องประชุม');
      return;
    }

    if (Number.isNaN(parsedCapacity) || parsedCapacity < 1) {
      Alert.alert('ความจุไม่ถูกต้อง', 'กรุณากรอกจำนวนความจุอย่างน้อย 1 คน');
      return;
    }

    setSaving(true);

    if (modalMode === 'add') {
      const { error } = await supabase.from('rooms').insert([
        {
          id: trimmedId,
          name: trimmedName,
          size: roomSize,
          capacity: parsedCapacity,
          equipment: roomEquipment.trim(),
        },
      ]);

      setSaving(false);

      if (error) {
        Alert.alert('เพิ่มห้องไม่สำเร็จ', error.message);
        return;
      }

      setModalVisible(false);
      Alert.alert('สำเร็จ', `เพิ่มห้องประชุม ${trimmedName} เรียบร้อยแล้ว`);
      fetchRooms();
    } else {
      const { error } = await supabase
        .from('rooms')
        .update({
          name: trimmedName,
          size: roomSize,
          capacity: parsedCapacity,
          equipment: roomEquipment.trim(),
        })
        .eq('id', roomId);

      setSaving(false);

      if (error) {
        Alert.alert('บันทึกไม่สำเร็จ', error.message);
        return;
      }

      setModalVisible(false);
      Alert.alert('สำเร็จ', `อัปเดตข้อมูลห้อง ${trimmedName} เรียบร้อยแล้ว`);
      fetchRooms();
    }
  };

  const filteredRooms = rooms.filter((r) => {
    const keyword = searchText.toLowerCase();
    return (
      r.name.toLowerCase().includes(keyword) ||
      r.id.toLowerCase().includes(keyword) ||
      (r.equipment || '').toLowerCase().includes(keyword)
    );
  });

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <View>
          <Text style={styles.brand}>MEETROOM ADMIN</Text>
          <Text style={styles.screenTitle}>จัดการห้องประชุม</Text>
        </View>

        {/* ปุ่มเพิ่มห้องประชุม */}
        <TouchableOpacity style={styles.addBtn} onPress={openAddModal}>
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text style={styles.addBtnText}>เพิ่มห้องประชุม</Text>
        </TouchableOpacity>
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
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>รายการห้องประชุมทั้งหมด</Text>
              <Text style={styles.countText}>ทั้งหมด {filteredRooms.length} ห้อง</Text>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.roomCard}>
            <View style={styles.cardTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.roomTitle}>{item.name}</Text>
                <Text style={styles.roomSub}>
                  รหัส: {item.id} • ขนาด {item.size} • จุได้สูงสุด {item.capacity} คน
                </Text>
                <Text style={styles.roomEquip}>อุปกรณ์: {item.equipment || '-'}</Text>
              </View>
              <View
                style={[
                  styles.sizeBadge,
                  item.size === 'L' ? styles.badgeL : styles.badgeSM,
                ]}
              >
                <Text
                  style={[
                    styles.sizeBadgeText,
                    item.size === 'L' ? styles.textL : styles.textSM,
                  ]}
                >
                  ขนาด {item.size}
                </Text>
              </View>
            </View>

            <View style={styles.cardBottom}>
              <Text style={styles.ruleHint}>
                {item.size === 'L' ? 'ต้องอนุมัติก่อนใช้งาน' : 'อนุมัติอัตโนมัติ'}
              </Text>
              <View style={styles.cardActions}>
                <TouchableOpacity
                  style={styles.editBtn}
                  onPress={() => openEditModal(item)}
                >
                  <Ionicons name="create-outline" size={15} color="#FFFFFF" />
                  <Text style={styles.editBtnText}>แก้ไข</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => handleDeleteRoom(item)}
                >
                  <Ionicons name="trash-outline" size={15} color="#FFFFFF" />
                  <Text style={styles.deleteBtnText}>ลบ</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      />

      {/* Popup เพิ่ม / แก้ไข ข้อมูลห้องประชุม */}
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
                  <Text style={styles.modalTitle}>
                    {modalMode === 'add' ? 'เพิ่มห้องประชุมใหม่' : 'แก้ไขข้อมูลห้องประชุม'}
                  </Text>
                  {modalMode === 'edit' && (
                    <Text style={styles.modalSub}>รหัสห้อง: {roomId}</Text>
                  )}
                </View>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Ionicons name="close" size={24} color="#64748B" />
                </TouchableOpacity>
              </View>

              {modalMode === 'add' && (
                <>
                  <Text style={styles.inputLabel}>รหัสห้องประชุม</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={roomId}
                    onChangeText={setRoomId}
                    placeholder="เช่น R01, ROOM-A"
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="characters"
                  />
                </>
              )}

              <Text style={styles.inputLabel}>ชื่อห้องประชุม</Text>
              <TextInput
                style={styles.modalInput}
                value={roomName}
                onChangeText={setRoomName}
                placeholder="เช่น ห้องประชุม A"
                placeholderTextColor="#94A3B8"
              />

              <Text style={styles.inputLabel}>ขนาดห้อง</Text>
              <View style={styles.sizeRow}>
                {(['S', 'M', 'L'] as const).map((sz) => (
                  <TouchableOpacity
                    key={sz}
                    style={[styles.sizeOption, roomSize === sz && styles.sizeOptionActive]}
                    onPress={() => setRoomSize(sz)}
                  >
                    <Text
                      style={[
                        styles.sizeOptionText,
                        roomSize === sz && styles.sizeOptionTextActive,
                      ]}
                    >
                      ขนาด {sz}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>ความจุสูงสุด (คน)</Text>
              <TextInput
                style={styles.modalInput}
                value={roomCapacity}
                onChangeText={setRoomCapacity}
                keyboardType="number-pad"
                placeholder="เช่น 10"
                placeholderTextColor="#94A3B8"
              />

              <Text style={styles.inputLabel}>อุปกรณ์ภายในห้อง</Text>
              <TextInput
                style={[styles.modalInput, styles.textArea]}
                value={roomEquipment}
                onChangeText={setRoomEquipment}
                placeholder="เช่น โปรเจกเตอร์, ไวท์บอร์ด, ไมโครโฟน"
                placeholderTextColor="#94A3B8"
                multiline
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
                  onPress={handleSave}
                  disabled={saving}
                >
                  <Text style={styles.confirmModalText}>
                    {saving
                      ? 'กำลังบันทึก...'
                      : modalMode === 'add'
                        ? 'เพิ่มห้องประชุม'
                        : 'บันทึกการแก้ไข'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <BottomNav role="admin" active="rooms" email={email} name={name} />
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
  brand: { fontSize: 13, fontWeight: '800', color: '#1E3A8A' },
  screenTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#16A34A',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  listContent: { padding: 14, paddingBottom: 24 },
  filterBox: { marginBottom: 10 },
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
  sizeBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeSM: { backgroundColor: '#EFF6FF' },
  badgeL: { backgroundColor: '#FEF3C7' },
  sizeBadgeText: { fontSize: 11, fontWeight: '700' },
  textSM: { color: '#1D4ED8' },
  textL: { color: '#B45309' },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  ruleHint: { fontSize: 12, color: '#64748B' },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#1E3A8A',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  editBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DC2626',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  deleteBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },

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
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  modalSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
  inputLabel: { fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 6, marginTop: 8 },
  modalInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
  },
  textArea: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  sizeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  sizeOption: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  sizeOptionActive: {
    backgroundColor: '#1E3A8A',
    borderColor: '#1E3A8A',
  },
  sizeOptionText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  sizeOptionTextActive: { color: '#FFFFFF' },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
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