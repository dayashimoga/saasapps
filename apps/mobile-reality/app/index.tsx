import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Stack } from 'expo-router';
import { useRealitySearch } from '@monorepo/api-sdk';

export default function DashboardScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Reality Search' }} />
      <View style={styles.header}>
        <Text style={styles.title}>Reality Search Mobile</Text>
        <Text style={styles.subtitle}>Reality Search Engine</Text>
      </View>
      <RealityContent />
    </ScrollView>
  );
}

function RealityContent() {
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState('');
  const { data, isLoading } = useRealitySearch(searched);
  return (
    <View style={{ marginTop: 8 }}>
      <Text style={styles.sectionTitle}>Search the Real World</Text>
      <TextInput style={styles.searchInput} placeholder="Search physical coordinates..." placeholderTextColor="#64748b" value={query} onChangeText={setQuery} />
      <TouchableOpacity style={styles.searchButton} onPress={() => setSearched(query)}>
        <Text style={styles.searchButtonText}>Reality Query</Text>
      </TouchableOpacity>
      {isLoading ? <ActivityIndicator size="small" color="#6366f1" /> : (
        data?.results?.map((r, idx) => (
          <View key={idx} style={styles.itemCard}>
            <Text style={styles.itemHeader}>{r.title}</Text>
            <Text style={styles.itemSub}>{r.snippet}</Text>
            <Text style={styles.itemScore}>{r.reliability}% verified</Text>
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
  searchInput: { backgroundColor: '#0f172a', borderRadius: 8, padding: 12, borderWidth: 1, borderColor: '#1e293b', color: '#e2e8f0', fontSize: 14, marginBottom: 12 },
  searchButton: { backgroundColor: '#6366f1', borderRadius: 8, padding: 12, alignItems: 'center', marginBottom: 20 },
  searchButtonText: { color: '#ffffff', fontWeight: 'bold', fontSize: 14 },
  itemCard: { backgroundColor: '#0f172a', borderRadius: 8, padding: 12, borderWidth: 1, borderColor: '#1e293b', marginBottom: 10 },
  itemHeader: { fontSize: 14, fontWeight: 'bold', color: '#ffffff' },
  itemSub: { fontSize: 12, color: '#94a3b8', marginTop: 2 },
  itemScore: { fontSize: 11, color: '#10b981', fontWeight: 'bold', marginTop: 4 },
});
