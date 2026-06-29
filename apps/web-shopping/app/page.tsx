'use client';
import React from 'react';
import { ProductEngine } from '@monorepo/core';

export default function Page() {
  return (
    <ProductEngine 
      productId="shopping" 
      title="Smart Shopping" 
      description="Universal Smart Shopping Assistant" 
    />
  );
}
