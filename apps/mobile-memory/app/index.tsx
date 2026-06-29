import React, { useState, useCallback } from 'react';
import { StyleSheet, Text, View, ScrollView, ActivityIndicator, TextInput, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import { Stack } from 'expo-router';
import { useAIMemories } from '@monorepo/api-sdk';

export default function DashboardScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const { data: memories, isLoading, addMemory, deleteMemory } = useAIMemories({ q: searchQuery });
  const [refreshing, setRefreshing] = useState(false);
  const [text, setText] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [category, setCategory] = useState('general');

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    // React Query refetches automatically when calling reset/invalidate, or we can wait a bit
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  const handleAdd = async () => {
    if (!text.trim()) {
      Alert.alert('Validation Error', 'Memory trace text cannot be empty.');
      return;
    }
    const tags = tagInput.split(',').map(t => t.trim().toLowerCase()).filter(Boolean);
    try {
      await addMemory({ text: text.trim(), tags: tags.length ? tags : ['general'], category });
      setText('');
      setTagInput('');
      Alert.alert('Success', 'Memory registered securely on the edge cluster.');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to register memory trace.');
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      'Delete Memory',
      'Are you sure you want to permanently remove this memory trace from your AI Layer?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteMemory(id);
              Alert.alert('Success', 'Memory trace removed.');
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to delete.');
            }
          }
        }
      ]
    );
  };

  return (
    <ScrollView 
      style={styles.container} 
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6366f1" />
      }
    >
      <Stack.Screen options={{ title: 'Memory Layer' }} />
      <View style={styles.header}>
        <Text style={styles.title}>Memory Layer Mobile</Text>
        <Text style={styles.subtitle}>AI Memory Layer for Humanity</Text>
      </View>

      {/* Record Form */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Record AI Memory</Text>
        <TextInput
          placeholder="What would you like the AI layer to remember?"
          placeholderTextColor="#64748b"
          value={text}
          onChangeText={setText}
          style={styles.inputArea}
          multiline
          numberOfLines={3}
        />
        <TextInput
          placeholder="Tags (comma-separated)"
          placeholderTextColor="#64748b"
          value={tagInput}
          onChangeText={setTagInput}
          style={styles.input}
        />
        <TouchableOpacity style={styles.button} onPress={handleAdd}>
          <Text style={styles.buttonText}>Register Trace</Text>
        </TouchableOpacity>
      </View>

      {/* Search Input */}
      <TextInput
        placeholder="Filter memories..."
        placeholderTextColor="#64748b"
        value={searchQuery}
        onChangeText={setSearchQuery}
        style={styles.searchBar}
      />

      {/* List */}
      <View style={{ marginTop: 8 }}>
        <Text style={styles.sectionTitle}>Stored AI Memories ({memories?.length || 0})</Text>
        {isLoading ? (
          <ActivityIndicator size="small" color="#6366f1" style={{ marginTop: 12 }} />
        ) : memories && memories.length > 0 ? (
          memories.map((m) => (
            <View key={m.id} style={styles.itemCard}>
              <View style={styles.itemHeaderContainer}>
                <View style={styles.categoryBadge}>
                  <Text style={styles.categoryText}>{m.category || 'general'}</Text>
                </View>
                <TouchableOpacity onPress={() => handleDelete(m.id)}>
                  <Text style={styles.deleteButtonText}>Delete</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.itemText}>{m.text}</Text>
              <View style={styles.tagContainer}>
                {m.tags?.map((t) => (
                  <View key={t} style={styles.tag}><Text style={styles.tagText}>{t}</Text></View>
                ))}
              </View>
              <Text style={styles.itemScore}>{(m.score * 100).toFixed(0)}% relevance</Text>
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>No memories recorded yet.</Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#020617' },
  content: { padding: 20 },
  header: { marginBottom: 20 },
  title: { fontSize: 24, fontWeight: '900', color: '#ffffff' },
  subtitle: { fontSize: 13, color: '#94a3b8', marginTop: 4 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#ffffff', marginBottom: 12 },
  card: { backgroundColor: '#0f172a', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#1e293b', marginBottom: 16 },
  cardTitle: { fontSize: 15, fontWeight: 'bold', color: '#ffffff', marginBottom: 10 },
  input: { backgroundColor: '#1e293b', color: '#ffffff', borderRadius: 8, padding: 10, fontSize: 13, marginBottom: 10, borderWidth: 1, borderColor: '#334155' },
  inputArea: { backgroundColor: '#1e293b', color: '#ffffff', borderRadius: 8, padding: 10, fontSize: 13, marginBottom: 10, minHeight: 60, textAlignVertical: 'top', borderWidth: 1, borderColor: '#334155' },
  button: { backgroundColor: '#6366f1', borderRadius: 8, paddingVertical: 12, alignItems: 'center' },
  buttonText: { color: '#ffffff', fontSize: 13, fontWeight: 'bold' },
  searchBar: { backgroundColor: '#0f172a', color: '#ffffff', borderRadius: 10, padding: 12, fontSize: 13, marginBottom: 16, borderWidth: 1, borderColor: '#1e293b' },
  itemCard: { backgroundColor: '#0f172a', borderRadius: 8, padding: 12, borderWidth: 1, borderColor: '#1e293b', marginBottom: 10 },
  itemHeaderContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  categoryBadge: { backgroundColor: '#312e81', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  categoryText: { fontSize: 9, color: '#a5b4fc', fontWeight: 'bold', textTransform: 'uppercase' },
  deleteButtonText: { fontSize: 11, color: '#ef4444', fontWeight: 'bold' },
  itemText: { fontSize: 14, color: '#e2e8f0', lineHeight: 20 },
  itemScore: { fontSize: 11, color: '#10b981', fontWeight: 'bold', marginTop: 6 },
  tagContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 6 },
  tag: { backgroundColor: '#1e293b', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  tagText: { fontSize: 10, color: '#94a3b8', fontWeight: 'bold', textTransform: 'uppercase' },
  emptyText: { color: '#64748b', fontSize: 13, textAlign: 'center', marginTop: 20, fontStyle: 'italic' },
});
