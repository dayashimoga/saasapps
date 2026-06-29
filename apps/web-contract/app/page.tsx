'use client';
import React from 'react';
import { ProductEngine } from '@monorepo/core';

export default function Page() {
  return (
    <ProductEngine 
      productId="contract" 
      title="Contract OS" 
      description="AI Contract Operating System" 
    />
  );
}
