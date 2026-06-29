'use client';
import React from 'react';
import { ProductEngine } from '@monorepo/core';

export default function Page() {
  return (
    <ProductEngine 
      productId="reality" 
      title="Reality Search" 
      description="Reality Search Engine" 
    />
  );
}
