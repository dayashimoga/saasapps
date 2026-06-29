'use client';
import React from 'react';
import { ProductEngine } from '@monorepo/core';

export default function Page() {
  return (
    <ProductEngine 
      productId="knowledge-graph" 
      title="Knowledge Graph" 
      description="Company Knowledge Graph" 
    />
  );
}
