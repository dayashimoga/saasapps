import React from 'react';
import { StyleSheet, Text, View, ScrollView, ActivityIndicator } from 'react-native';
import { Stack } from 'expo-router';
import { useEmployees } from '@monorepo/api-sdk';

export default function DashboardScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Digital Employees' }} />
      <View style={styles.header}>
        <Text style={styles.title}>Digital Employees Mobile</Text>
        <Text style={styles.subtitle}>Autonomous Digital Employees</Text>
      </View>
      <EmployeesContent />
    </ScrollView>
  );
}

function EmployeesContent() {
  const { data: employees, isLoading } = useEmployees();
  return (
    <View style={{ marginTop: 8 }}>
      <Text style={styles.sectionTitle}>Active Agents</Text>
      {isLoading ? <ActivityIndicator size="small" color="#6366f1" /> : (
        employees?.map((e) => (
          <View key={e.id} style={styles.itemCard}>
            <Text style={styles.itemHeader}>{e.name}</Text>
            <Text style={styles.itemSub}>{e.role}</Text>
            <Text style={styles.itemStatus}>Status: {e.status?.toUpperCase()}</Text>
            <View style={styles.tagContainer}>
              {e.skills?.map((s) => (
                <View key={s} style={styles.tag}><Text style={styles.tagText}>{s}</Text></View>
              ))}
            </View>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#020617' },
  content: { padding: 20 },
  header: { marginBottom: 24 },
  title: { fontSize: 26, fontWeight: '900', color: '#ffffff' },
  subtitle: { fontSize: 14, color: '#94a3b8', marginTop: 4 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#ffffff', marginBottom: 12 },
  itemCard: { backgroundColor: '#0f172a', borderRadius: 8, padding: 12, borderWidth: 1, borderColor: '#1e293b', marginBottom: 10 },
  itemHeader: { fontSize: 14, fontWeight: 'bold', color: '#ffffff' },
  itemSub: { fontSize: 12, color: '#94a3b8', marginTop: 2 },
  itemStatus: { fontSize: 11, color: '#6366f1', fontWeight: 'bold', marginTop: 4 },
  tagContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 6 },
  tag: { backgroundColor: '#1e293b', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  tagText: { fontSize: 10, color: '#94a3b8', fontWeight: 'bold', textTransform: 'uppercase' },
});
