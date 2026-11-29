import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

interface Props {
  role: 'user' | 'admin';
  active: 'rooms' | 'bookings' | 'approvals' | 'profile';
  email: string;
  name: string;
}

export default function BottomNav({ role, active, email, name }: Props) {
  const router = useRouter();
  const params = { email, name, role };

  if (role === 'admin') {
    return (
      <View style={styles.bar}>
        <TouchableOpacity
          style={styles.item}
          onPress={() => router.replace({ pathname: '/admin', params })}
        >
          <Ionicons
            name={active === 'rooms' ? 'business' : 'business-outline'}
            size={20}
            color={active === 'rooms' ? '#1D4ED8' : '#64748B'}
          />
          <Text style={[styles.label, active === 'rooms' && styles.activeLabel]}>
            ห้องประชุม
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.item}
          onPress={() => router.replace({ pathname: '/admin-approvals', params })}
        >
          <Ionicons
            name={active === 'approvals' ? 'calendar' : 'calendar-outline'}
            size={20}
            color={active === 'approvals' ? '#1D4ED8' : '#64748B'}
          />
          <Text style={[styles.label, active === 'approvals' && styles.activeLabel]}>
            รายการที่รออนุมัติ
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.item}
          onPress={() => router.replace({ pathname: '/profile', params })}
        >
          <Ionicons
            name={active === 'profile' ? 'person' : 'person-outline'}
            size={20}
            color={active === 'profile' ? '#1D4ED8' : '#64748B'}
          />
          <Text style={[styles.label, active === 'profile' && styles.activeLabel]}>
            บัญชี
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.bar}>
      <TouchableOpacity
        style={styles.item}
        onPress={() => router.replace({ pathname: '/user', params })}
      >
        <Ionicons
          name={active === 'rooms' ? 'business' : 'business-outline'}
          size={20}
          color={active === 'rooms' ? '#1D4ED8' : '#64748B'}
        />
        <Text style={[styles.label, active === 'rooms' && styles.activeLabel]}>
          ห้องประชุม
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.item}
        onPress={() => router.replace({ pathname: '/my-bookings', params })}
      >
        <Ionicons
          name={active === 'bookings' ? 'calendar' : 'calendar-outline'}
          size={20}
          color={active === 'bookings' ? '#1D4ED8' : '#64748B'}
        />
        <Text style={[styles.label, active === 'bookings' && styles.activeLabel]}>
          การจองของฉัน
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.item}
        onPress={() => router.replace({ pathname: '/profile', params })}
      >
        <Ionicons
          name={active === 'profile' ? 'person' : 'person-outline'}
          size={20}
          color={active === 'profile' ? '#1D4ED8' : '#64748B'}
        />
        <Text style={[styles.label, active === 'profile' && styles.activeLabel]}>
          บัญชี
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingVertical: 8,
    paddingBottom: 12,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  label: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
  },
  activeLabel: {
    color: '#1D4ED8',
    fontWeight: '700',
  },
});