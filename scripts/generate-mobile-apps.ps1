$products = @(
  [PSCustomObject]@{ id = 'memory'; title = 'Memory Layer'; desc = 'AI Memory Layer for Humanity' },
  [PSCustomObject]@{ id = 'employees'; title = 'Digital Employees'; desc = 'Autonomous Digital Employees' },
  [PSCustomObject]@{ id = 'reality'; title = 'Reality Search'; desc = 'Reality Search Engine' },
  [PSCustomObject]@{ id = 'enterprise-search'; title = 'Enterprise Search'; desc = 'Enterprise Search Across Everything' },
  [PSCustomObject]@{ id = 'vault'; title = 'Data Vault'; desc = 'Personal Data Vault' },
  [PSCustomObject]@{ id = 'contract'; title = 'Contract OS'; desc = 'AI Contract Operating System' },
  [PSCustomObject]@{ id = 'feedback'; title = 'Feedback Intel'; desc = 'Customer Feedback Intelligence Platform' },
  [PSCustomObject]@{ id = 'knowledge-graph'; title = 'Knowledge Graph'; desc = 'Company Knowledge Graph' },
  [PSCustomObject]@{ id = 'shopping'; title = 'Smart Shopping'; desc = 'Universal Smart Shopping Assistant' },
  [PSCustomObject]@{ id = 'investment'; title = 'Investment Co-Pilot'; desc = 'AI Investment Co-Pilot' },
  [PSCustomObject]@{ id = 'creators'; title = 'Creator Payments'; desc = 'Creator Micro-Payment Platform' },
  [PSCustomObject]@{ id = 'learning'; title = 'Gamified Learning'; desc = 'Gamified Learning Companion' },
  [PSCustomObject]@{ id = 'sustainability'; title = 'Sustainability Tracker'; desc = 'Sustainability Tracker' }
)

$ROOT = Resolve-Path "."

foreach ($p in $products) {
  $dirName = "mobile-$($p.id)"
  $appPath = Join-Path $ROOT "apps\$dirName"
  $appSub = Join-Path $appPath "app"
  
  # Create folders
  if (-not (Test-Path $appSub)) {
    New-Item -ItemType Directory -Force -Path $appSub | Out-Null
  }

  # 1. package.json
  $pkg = @"
{
  "name": "@monorepo/mobile-$($p.id)",
  "version": "1.0.0",
  "private": true,
  "main": "expo-router/entry",
  "scripts": {
    "start": "expo start",
    "android": "expo start --android",
    "ios": "expo start --ios",
    "web": "expo start --web"
  },
  "dependencies": {
    "expo": "~51.0.0",
    "expo-router": "~3.5.15",
    "react-native": "0.74.1",
    "react-native-safe-area-context": "4.10.1",
    "react-native-screens": "3.31.1",
    "expo-status-bar": "~1.12.1",
    "react": "18.2.0",
    "react-dom": "18.2.0",
    "react-native-web": "~0.19.10",
    "lucide-react-native": "^0.395.0",
    "@tanstack/react-query": "^5.50.1",
    "@monorepo/shared-types": "*",
    "@monorepo/api-sdk": "*"
  },
  "devDependencies": {
    "typescript": "^5.5.2",
    "@types/react": "~18.2.45"
  }
}
"@
  Set-Content -Path (Join-Path $appPath "package.json") -Value $pkg -Encoding UTF8

  # 2. tsconfig.json
  $tsconfig = @"
{
  "extends": "../../tsconfig.json",
  "compilerOptions": {
    "jsx": "react-jsx"
  }
}
"@
  Set-Content -Path (Join-Path $appPath "tsconfig.json") -Value $tsconfig -Encoding UTF8

  # 3. app.json
  $appJson = @"
{
  "expo": {
    "name": "$($p.title) Mobile",
    "slug": "mobile-$($p.id)",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/icon.png",
    "userInterfaceStyle": "dark",
    "splash": {
      "image": "./assets/splash.png",
      "resizeMode": "contain",
      "backgroundColor": "#020617"
    },
    "ios": {
      "supportsTablet": true,
      "bundleIdentifier": "com.monorepo.$($p.id)"
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#020617"
      },
      "package": "com.monorepo.$($p.id)"
    },
    "web": {
      "favicon": "./assets/favicon.png"
    },
    "plugins": [
      "expo-router"
    ]
  }
}
"@
  Set-Content -Path (Join-Path $appPath "app.json") -Value $appJson -Encoding UTF8

  # Create assets directory and placeholder files to prevent Expo warnings
  $assetsPath = Join-Path $appPath "assets"
  if (-not (Test-Path $assetsPath)) {
    New-Item -ItemType Directory -Force -Path $assetsPath | Out-Null
  }
  Set-Content -Path (Join-Path $assetsPath "icon.png") -Value "placeholder"
  Set-Content -Path (Join-Path $assetsPath "splash.png") -Value "placeholder"
  Set-Content -Path (Join-Path $assetsPath "adaptive-icon.png") -Value "placeholder"
  Set-Content -Path (Join-Path $assetsPath "favicon.png") -Value "placeholder"

  # 4. app/_layout.tsx
  $layout = @"
import React from 'react';
import { Stack } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

const queryClient = new QueryClient();

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{
          headerStyle: { backgroundColor: '#0f172a' },
          headerTintColor: '#ffffff',
          headerTitleStyle: { fontWeight: 'bold' },
        }} />
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
"@
  Set-Content -Path (Join-Path $appSub "_layout.tsx") -Value $layout -Encoding UTF8

  # 5. app/index.tsx
  $page = @"
import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Stack } from 'expo-router';
import { 
  useAIMemories, useEmployees, useRealitySearch, useEnterpriseSearch, 
  useVaultSecrets, useContracts, useFeedbacks, useKnowledgeGraph, 
  useShoppingDeals, useInvestmentRecommendations, useMicroPayments, 
  useLearningCompanion, useSustainabilityTracker 
} from '@monorepo/api-sdk';

export default function DashboardScreen() {
  const productId = "${p.id}";
  const title = "${p.title}";
  const desc = "${p.desc}";

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: title }} />

      <View style={styles.header}>
        <Text style={styles.title}>{title} Mobile</Text>
        <Text style={styles.subtitle}>{desc}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Mobile Dashboard</Text>
        <Text style={styles.cardDesc}>This application is fully running on the shared React Native architecture, connected directly to your enterprise Cloudflare Workers edge nodes.</Text>
      </View>

      <ProductNativeContent productId={productId} />
    </ScrollView>
  );
}

function ProductNativeContent({ productId }: { productId: string }) {
  // Renders simple client interactions for each product using react-native components
  switch (productId) {
    case 'memory': return <AIMemoriesNative />;
    case 'employees': return <DigitalEmployeesNative />;
    case 'investment': return <InvestmentRecommendationsNative />;
    case 'sustainability': return <SustainabilityTrackerNative />;
    default:
      return (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Active Connection</Text>
          <Text style={styles.cardDesc}>Database synchronized. All services operational.</Text>
        </View>
      );
  }
}

function AIMemoriesNative() {
  const { data, isLoading } = useAIMemories();
  return (
    <View style={{ marginTop: 20 }}>
      <Text style={styles.sectionTitle}>Stored AI Memories</Text>
      {isLoading ? <ActivityIndicator size="small" color="#6366f1" /> : (
        data?.map(m => (
          <View key={m.id} style={styles.itemCard}>
            <Text style={styles.itemText}>{m.text}</Text>
            <Text style={styles.itemScore}>{(m.score * 100).toFixed(0)}% relevance</Text>
          </View>
        ))
      )}
    </View>
  );
}

function DigitalEmployeesNative() {
  const { data, isLoading } = useEmployees();
  return (
    <View style={{ marginTop: 20 }}>
      <Text style={styles.sectionTitle}>Active Agents</Text>
      {isLoading ? <ActivityIndicator size="small" color="#6366f1" /> : (
        data?.map(e => (
          <View key={e.id} style={styles.itemCard}>
            <Text style={styles.itemHeader}>{e.name}</Text>
            <Text style={styles.itemSub}>{e.role}</Text>
            <Text style={styles.itemStatus}>Status: {e.status}</Text>
          </View>
        ))
      )}
    </View>
  );
}

function InvestmentRecommendationsNative() {
  const { data, isLoading } = useInvestmentRecommendations();
  return (
    <View style={{ marginTop: 20 }}>
      <Text style={styles.sectionTitle}>Buy/Sell Ratings</Text>
      {isLoading ? <ActivityIndicator size="small" color="#6366f1" /> : (
        data?.map(r => (
          <View key={r.id} style={styles.itemCard}>
            <Text style={styles.itemHeader}>{r.ticker} - {r.action.toUpperCase()}</Text>
            <Text style={styles.itemSub}>{r.ratingReason}</Text>
          </View>
        ))
      )}
    </View>
  );
}

function SustainabilityTrackerNative() {
  const { data, isLoading } = useSustainabilityTracker();
  return (
    <View style={{ marginTop: 20 }}>
      <Text style={styles.sectionTitle}>Sustainability Footprints</Text>
      {isLoading ? <ActivityIndicator size="small" color="#6366f1" /> : (
        data?.map(f => (
          <View key={f.id} style={styles.itemCard}>
            <Text style={styles.itemHeader}>{f.activityType.toUpperCase()}</Text>
            <Text style={styles.itemSub}>Offset: {f.carbonOffsetKg} kg vs Output: {f.carbonOutputKg} kg</Text>
          </View>
        ))
      )}
    </View>
  );
}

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
  }
});
"@
  Set-Content -Path (Join-Path $appSub "index.tsx") -Value $page -Encoding UTF8

  Write-Host "Successfully created mobile structure for: $dirName"
}
