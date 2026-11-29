import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '../lib/supabase';
import BottomNav from '../components/BottomNav';

export default function ProfileScreen() {
  const router = useRouter();
  const {
    email = 'user@company.com',
    name = 'ผู้ใช้งาน',
    role = 'user',
  } = useLocalSearchParams<{
    email: string;
    name: string;
    role: 'user' | 'admin';
  }>();

  const [noShowCount, setNoShowCount] = useState(0);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    const { data } = await supabase
      .from('users')
      .select('no_show_count')
      .eq('email', email)
      .single();
    if (data) {
      setNoShowCount(data.no_show_count ?? 0);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <View>
          <Text style={styles.brand}>MEETROOM</Text>
          <Text style={styles.screenTitle}>Profile</Text>
        </View>
        <Text style={styles.companyTag}>Business Company</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.sectionLabel}>รายละเอียด</Text>

        <View style={styles.card}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>Profile</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.roleCaption}>
              ตำแหน่ง : {role === 'admin' ? 'Admin' : 'พนักงานประจำ'}
            </Text>
            <View style={styles.verifiedBadge}>
              <Text style={styles.verifiedText}>ยืนยันแล้ว</Text>
            </View>
          </View>

          <Text style={styles.nameText}>{name}</Text>
          <Text style={styles.emailText}>{email}</Text>
          <Text style={styles.noShowText}>
            ไม่มาใช้ห้องใน 30 วันล่าสุด : {noShowCount}/3 ครั้ง (R6)
          </Text>

          <TouchableOpacity style={styles.logoutBtn} onPress={() => router.replace('/')}>
            <Text style={styles.logoutText}>Log out</Text>
          </TouchableOpacity>
        </View>
      </View>

      <BottomNav role={role} active="profile" email={email} name={name} />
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
  content: { flex: 1, padding: 16 },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: '#334155', marginBottom: 10 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: '#E2E8F0',
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  avatarText: { fontSize: 13, color: '#475569', fontWeight: '600' },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  roleCaption: { fontSize: 12, color: '#64748B' },
  verifiedBadge: { backgroundColor: '#DCFCE7', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  verifiedText: { fontSize: 11, fontWeight: '700', color: '#15803D' },
  nameText: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  emailText: { fontSize: 12, color: '#64748B', marginTop: 2 },
  noShowText: { fontSize: 12, color: '#334155', marginTop: 10 },
  logoutBtn: {
    backgroundColor: '#EF4444',
    paddingVertical: 11,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 18,
  },
  logoutText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
});