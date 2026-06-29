'use client';
import React from 'react';
import { ProductEngine } from '@monorepo/core';

export default function Page() {
  return (
    <ProductEngine 
      productId="learning" 
      title="Gamified Learning" 
      description="Gamified Learning Companion" 
    />
  );
}
