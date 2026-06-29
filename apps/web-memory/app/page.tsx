'use client';
import React from 'react';
import { ProductEngine } from '@monorepo/core';

export default function Page() {
  return (
    <ProductEngine 
      productId="memory" 
      title="Memory Layer" 
      description="AI Memory Layer for Humanity" 
    />
  );
}
