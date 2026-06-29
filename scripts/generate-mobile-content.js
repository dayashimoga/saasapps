// Mobile app generation script - generates correct index.tsx for all 13 mobile apps
const fs = require('fs');
const path = require('path');

const products = [
  { id: 'memory', title: 'Memory Layer', desc: 'AI Memory Layer for Humanity', hook: 'useAIMemories', dataField: 'data', itemKey: 'id', itemTitle: 'text', itemSub: null, itemScore: { field: 'score', format: 'percent' }, tags: 'tags' },
  { id: 'employees', title: 'Digital Employees', desc: 'Autonomous Digital Employees', hook: 'useEmployees', dataField: 'data', itemKey: 'id', itemTitle: 'name', itemSub: 'role', itemStatus: 'status', tags: 'skills' },
  { id: 'reality', title: 'Reality Search', desc: 'Reality Search Engine', search: true, searchHook: 'useRealitySearch', searchPlaceholder: 'Search physical coordinates...' },
  { id: 'enterprise-search', title: 'Enterprise Search', desc: 'Enterprise Search Across Everything', search: true, searchHook: 'useEnterpriseSearch', searchPlaceholder: 'Search Slack, Email, PDF...' },
  { id: 'vault', title: 'Data Vault', desc: 'Personal Data Vault', hook: 'useVaultSecrets', dataField: 'data', itemKey: 'recordId', itemTitle: 'secretName', itemSub: 'encryptedValue' },
  { id: 'contract', title: 'Contract OS', desc: 'AI Contract Operating System', hook: 'useContracts', dataField: 'data', itemKey: 'contractId', itemTitle: 'title', itemSub: 'clientName', itemStatus: 'status' },
  { id: 'feedback', title: 'Feedback Intel', desc: 'Customer Feedback Intelligence', hook: 'useFeedbacks', dataField: 'data', itemKey: 'id', itemTitle: 'customerEmail', itemSub: 'feedbackText', itemStatus: 'sentiment' },
  { id: 'knowledge-graph', title: 'Knowledge Graph', desc: 'Company Knowledge Graph', hook: 'useKnowledgeGraph', isGraph: true },
  { id: 'shopping', title: 'Shopping Assistant', desc: 'Universal Smart Shopping', search: true, searchHook: 'useShoppingDeals', searchPlaceholder: 'Compare products...' },
  { id: 'investment', title: 'Investment Copilot', desc: 'AI Investment Co-Pilot', hook: 'useInvestmentRecommendations', dataField: 'data', itemKey: 'id', itemTitle: 'ticker', itemSub: 'ratingReason', itemStatus: 'action' },
  { id: 'creators', title: 'Creator Payments', desc: 'Creator Micro-Payment Platform', hook: 'useMicroPayments', dataField: 'data', itemKey: 'paymentId', itemTitle: 'creatorId', itemSub: 'senderNote', itemAmount: 'amount' },
  { id: 'learning', title: 'Learning Companion', desc: 'Gamified Learning Companion', hook: 'useLearningCompanion', dataField: 'data', itemKey: 'lessonId', itemTitle: 'title', itemSub: 'subject', itemCompleted: 'completed', itemPoints: 'pointsEarned' },
  { id: 'sustainability', title: 'Sustainability', desc: 'Sustainability Tracker', hook: 'useSustainabilityTracker', dataField: 'data', itemKey: 'id', itemTitle: 'activityType', itemCarbon: true },
];

function generateMobileApp(product) {
  const hookImport = product.search ? product.searchHook : product.hook;
  
  return `import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Stack } from 'expo-router';
import { ${hookImport} } from '@monorepo/api-sdk';

export default function DashboardScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: '${product.title}' }} />

      <View style={styles.header}>
        <Text style={styles.title}>${product.title} Mobile</Text>
        <Text style={styles.subtitle}>${product.desc}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Mobile Dashboard</Text>
        <Text style={styles.cardDesc}>Connected to enterprise Cloudflare Workers edge infrastructure. All data synchronized in real-time.</Text>
      </View>

      <${product.id.replace(/-([a-z])/g, (_, c) => c.toUpperCase()).replace(/^[a-z]/, c => c.toUpperCase())}Content />
    </ScrollView>
  );
}

${generateContentComponent(product)}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#020617',
  },
  content: {
    padding: 20,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    color: '#ffffff',
  },
  subtitle: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 6,
  },
  cardDesc: {
    fontSize: 13,
    color: '#94a3b8',
    lineHeight: 18,
  },
  itemCard: {
    backgroundColor: '#0f172a',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 10,
  },
  itemText: {
    fontSize: 14,
    color: '#e2e8f0',
  },
  itemScore: {
    fontSize: 11,
    color: '#10b981',
    fontWeight: 'bold',
    marginTop: 4,
  },
  itemHeader: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  itemSub: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  itemStatus: {
    fontSize: 11,
    color: '#6366f1',
    fontWeight: 'bold',
    marginTop: 4,
  },
  searchInput: {
    backgroundColor: '#0f172a',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
    color: '#e2e8f0',
    fontSize: 14,
    marginBottom: 12,
  },
  searchButton: {
    backgroundColor: '#6366f1',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  searchButtonText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  tagContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 6,
  },
  tag: {
    backgroundColor: '#1e293b',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  tagText: {
    fontSize: 10,
    color: '#94a3b8',
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
});
`;
}

function generateContentComponent(product) {
  const compName = product.id.replace(/-([a-z])/g, (_, c) => c.toUpperCase()).replace(/^[a-z]/, c => c.toUpperCase()) + 'Content';

  if (product.search) {
    return `function ${compName}() {
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState('');
  const result = ${product.searchHook}(searched);

  return (
    <View style={{ marginTop: 8 }}>
      <Text style={styles.sectionTitle}>Search</Text>
      <TextInput
        style={styles.searchInput}
        placeholder="${product.searchPlaceholder}"
        placeholderTextColor="#64748b"
        value={query}
        onChangeText={setQuery}
      />
      <TouchableOpacity style={styles.searchButton} onPress={() => setSearched(query)}>
        <Text style={styles.searchButtonText}>Search</Text>
      </TouchableOpacity>
      {result.isLoading ? <ActivityIndicator size="small" color="#6366f1" /> : (
        ${product.searchHook === 'useRealitySearch'
          ? `result.data?.results?.map((r: any, idx: number) => (
          <View key={idx} style={styles.itemCard}>
            <Text style={styles.itemHeader}>{r.title}</Text>
            <Text style={styles.itemSub}>{r.snippet}</Text>
            <Text style={styles.itemScore}>{r.reliability}% verified</Text>
          </View>
        ))`
          : product.searchHook === 'useEnterpriseSearch'
          ? `result.data?.map((doc: any) => (
          <View key={doc.docId} style={styles.itemCard}>
            <Text style={styles.itemStatus}>{doc.type?.toUpperCase()}</Text>
            <Text style={styles.itemHeader}>{doc.title}</Text>
            <Text style={styles.itemSub}>{doc.content}</Text>
          </View>
        ))`
          : `result.data?.map((deal: any) => (
          <View key={deal.id} style={styles.itemCard}>
            <Text style={styles.itemHeader}>{deal.productName}</Text>
            <Text style={styles.itemSub}>{deal.storeName} | Save {deal.savingPercent}%</Text>
            <Text style={styles.itemScore}>\${deal.dealPrice} (was \${deal.originalPrice})</Text>
          </View>
        ))`}
      )}
    </View>
  );
}`;
  }

  if (product.isGraph) {
    return `function ${compName}() {
  const { data: graph, isLoading } = ${product.hook}();
  return (
    <View style={{ marginTop: 8 }}>
      <Text style={styles.sectionTitle}>Knowledge Entities</Text>
      {isLoading ? <ActivityIndicator size="small" color="#6366f1" /> : (
        <>
          {graph?.nodes?.map((n: any) => (
            <View key={n.id} style={styles.itemCard}>
              <Text style={styles.itemHeader}>{n.label}</Text>
              <Text style={styles.itemStatus}>{n.type?.toUpperCase()}</Text>
            </View>
          ))}
          <Text style={[styles.sectionTitle, { marginTop: 16 }]}>Relationships</Text>
          {graph?.edges?.map((e: any) => (
            <View key={e.id} style={styles.itemCard}>
              <Text style={styles.itemSub}>{e.source} → {e.relationship} → {e.target}</Text>
            </View>
          ))}
        </>
      )}
    </View>
  );
}`;
  }

  // Standard list view
  let itemRender;
  if (product.itemScore) {
    itemRender = `<View key={item.${product.itemKey}} style={styles.itemCard}>
              <Text style={styles.itemText}>{item.${product.itemTitle}}</Text>
              ${product.tags ? `<View style={styles.tagContainer}>{item.${product.tags}?.map((t: string) => (<View key={t} style={styles.tag}><Text style={styles.tagText}>{t}</Text></View>))}</View>` : ''}
              <Text style={styles.itemScore}>{(item.${product.itemScore.field} * 100).toFixed(0)}% relevance</Text>
            </View>`;
  } else if (product.itemCarbon) {
    itemRender = `<View key={item.${product.itemKey}} style={styles.itemCard}>
              <Text style={styles.itemHeader}>{item.activityType?.toUpperCase()}</Text>
              <Text style={styles.itemSub}>Offset: {item.carbonOffsetKg} kg vs Output: {item.carbonOutputKg} kg</Text>
              <Text style={styles.itemScore}>+{item.pointsEarned} EcoPoints</Text>
            </View>`;
  } else if (product.itemAmount) {
    itemRender = `<View key={item.${product.itemKey}} style={styles.itemCard}>
              <Text style={styles.itemHeader}>@{item.${product.itemTitle}}</Text>
              ${product.itemSub ? `<Text style={styles.itemSub}>{item.${product.itemSub}}</Text>` : ''}
              <Text style={styles.itemScore}>\${item.${product.itemAmount}?.toFixed(2)}</Text>
            </View>`;
  } else if (product.itemPoints) {
    itemRender = `<View key={item.${product.itemKey}} style={styles.itemCard}>
              <Text style={styles.itemHeader}>{item.${product.itemTitle}}</Text>
              <Text style={styles.itemSub}>{item.${product.itemSub}}</Text>
              <Text style={styles.itemStatus}>{item.${product.itemCompleted} ? 'Completed' : 'In Progress'}</Text>
              <Text style={styles.itemScore}>{item.${product.itemPoints}} XP</Text>
            </View>`;
  } else {
    itemRender = `<View key={item.${product.itemKey}} style={styles.itemCard}>
              <Text style={styles.itemHeader}>{item.${product.itemTitle}}</Text>
              ${product.itemSub ? `<Text style={styles.itemSub}>{item.${product.itemSub}}</Text>` : ''}
              ${product.itemStatus ? `<Text style={styles.itemStatus}>{item.${product.itemStatus}?.toUpperCase()}</Text>` : ''}
              ${product.tags ? `<View style={styles.tagContainer}>{item.${product.tags}?.map((t: string) => (<View key={t} style={styles.tag}><Text style={styles.tagText}>{t}</Text></View>))}</View>` : ''}
            </View>`;
  }

  return `function ${compName}() {
  const { ${product.dataField}: items, isLoading } = ${product.hook}();
  return (
    <View style={{ marginTop: 8 }}>
      <Text style={styles.sectionTitle}>${product.title} Data</Text>
      {isLoading ? <ActivityIndicator size="small" color="#6366f1" /> : (
        items?.map((item: any) => (
            ${itemRender}
        ))
      )}
    </View>
  );
}`;
}

// Generate all mobile apps
products.forEach(product => {
  const appDir = path.join(__dirname, '..', 'apps', `mobile-${product.id}`, 'app');
  const filePath = path.join(appDir, 'index.tsx');
  
  if (!fs.existsSync(appDir)) {
    fs.mkdirSync(appDir, { recursive: true });
  }
  
  const content = generateMobileApp(product);
  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`Generated: mobile-${product.id}/app/index.tsx`);
});

console.log('All mobile apps generated successfully.');
