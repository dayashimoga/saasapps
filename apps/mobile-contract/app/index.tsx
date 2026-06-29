import React from 'react';
import { StyleSheet, Text, View, ScrollView, ActivityIndicator } from 'react-native';
import { Stack } from 'expo-router';
import { useContracts } from '@monorepo/api-sdk';

export default function DashboardScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Contract OS' }} />
      <View style={styles.header}>
        <Text style={styles.title}>Contract OS Mobile</Text>
        <Text style={styles.subtitle}>AI Contract Operating System</Text>
      </View>
      <ContractContent />
    </ScrollView>
  );
}

function ContractContent() {
  const { data: contracts, isLoading } = useContracts();
  return (
    <View style={{ marginTop: 8 }}>
      <Text style={styles.sectionTitle}>Active Contracts</Text>
      {isLoading ? <ActivityIndicator size="small" color="#6366f1" /> : (
        contracts?.map((c) => (
          <View key={c.contractId} style={styles.itemCard}>
            <Text style={styles.itemHeader}>{c.title}</Text>
            <Text style={styles.itemSub}>Client: {c.clientName} | Value: ${c.value?.toLocaleString()}</Text>
            <Text style={styles.itemStatus}>{c.status?.toUpperCase()}</Text>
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
});
