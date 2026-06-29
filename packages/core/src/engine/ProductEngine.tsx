import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@monorepo/ui';
import { AuthProvider } from '@monorepo/authentication';
import { ProductDashboardShell } from './ProductDashboardShell';

const queryClient = new QueryClient();

interface EngineProps {
  productId: string;
  title: string;
  description: string;
}

export const ProductEngine: React.FC<EngineProps> = ({ productId, title, description }) => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ThemeProvider productId={productId}>
          <ProductDashboardShell productId={productId} title={title} description={description} />
        </ThemeProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};
