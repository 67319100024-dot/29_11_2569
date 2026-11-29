import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../lib/supabase';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('user@company.com');
  const [password, setPassword] = useState('1234');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('กรอกข้อมูลไม่ครบ', 'กรุณากรอกอีเมลบริษัทและรหัสผ่าน');
      return;
    }

    setLoading(true);
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email.trim().toLowerCase())
      .eq('password', password.trim())
      .single();
    setLoading(false);

    if (error || !data) {
      Alert.alert(
        'เข้าสู่ระบบไม่สำเร็จ',
        error?.message || 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'
      );
      return;
    }

    const navParams = {
      email: data.email,
      name: data.name,
      role: data.role,
    };

    if (data.role === 'admin') {
      router.replace({ pathname: '/admin', params: navParams });
    } else {
      router.replace({ pathname: '/user', params: navParams });
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        <View style={styles.brandBox}>
          <Text style={styles.brandTitle}>MEETROOM</Text>
          <Text style={styles.brandSub}>WORKPLACE</Text>
          <Text style={styles.desc}>พื้นที่สำหรับการทำงานร่วมกัน</Text>
          <Text style={styles.company}>Business Company</Text>
          <Text style={styles.hintTop}>เข้าสู่ระบบเพื่อค้นหาและจองห้องประชุม</Text>
        </View>

        <View style={styles.formCard}>
          <Text style={styles.label}>อีเมลบริษัท</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="name@company.com"
            placeholderTextColor="#94A3B8"
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <Text style={styles.label}>รหัสผ่าน</Text>
          <View style={styles.passRow}>
            <TextInput
              style={styles.passInput}
              value={password}
              onChangeText={setPassword}
              placeholder="กรอกรหัสผ่าน"
              placeholderTextColor="#94A3B8"
              secureTextEntry={!showPass}
            />
            <TouchableOpacity style={styles.showBtn} onPress={() => setShowPass(!showPass)}>
              <Text style={styles.showBtnText}>{showPass ? 'ซ่อน' : 'แสดง'}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.loginBtn} onPress={handleLogin} disabled={loading}>
            <Text style={styles.loginBtnText}>
              {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
            </Text>
          </TouchableOpacity>

          <View style={styles.quickBox}>
            <TouchableOpacity
              onPress={() => {
                setEmail('user@company.com');
                setPassword('1234');
              }}
            >
              <Text style={styles.quickText}>กรอกบัญชี User</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setEmail('admin@company.com');
                setPassword('1234');
              }}
            >
              <Text style={styles.quickText}>กรอกบัญชี Admin</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.footerNote}>
            ยังไม่มีบัญชี? ติดต่อผู้ดูแลระบบ{'\n'}สำหรับพนักงานและผู้ใช้งานที่ได้รับอนุญาตเท่านั้น
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  container: { flex: 1, justifyContent: 'center', paddingHorizontal: 20 },
  brandBox: { marginBottom: 18 },
  brandTitle: { fontSize: 22, fontWeight: '800', color: '#1E3A8A', letterSpacing: 1 },
  brandSub: { fontSize: 10, fontWeight: '700', color: '#64748B', letterSpacing: 2, marginBottom: 10 },
  desc: { fontSize: 12, color: '#64748B' },
  company: { fontSize: 20, fontWeight: '800', color: '#0F172A', marginTop: 2 },
  hintTop: { fontSize: 12, color: '#64748B', marginTop: 4 },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  label: { fontSize: 12, fontWeight: '600', color: '#334155', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
    marginBottom: 14,
  },
  passRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    marginBottom: 16,
  },
  passInput: { flex: 1, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: '#0F172A' },
  showBtn: { paddingHorizontal: 12, paddingVertical: 8 },
  showBtnText: { fontSize: 12, color: '#1D4ED8', fontWeight: '600' },
  loginBtn: {
    backgroundColor: '#1E3A8A',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  loginBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  quickBox: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  quickText: { fontSize: 12, color: '#1D4ED8', fontWeight: '600' },
  footerNote: { fontSize: 11, color: '#94A3B8', textAlign: 'center', marginTop: 14, lineHeight: 16 },
});