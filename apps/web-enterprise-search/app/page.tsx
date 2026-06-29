'use client';
import React from 'react';
import { ProductEngine } from '@monorepo/core';

export default function Page() {
  return (
    <ProductEngine 
      productId="enterprise-search" 
      title="Enterprise Search" 
      description="Enterprise Search Across Everything" 
    />
  );
}
