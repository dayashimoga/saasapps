'use client';
import React from 'react';
import { ProductEngine } from '@monorepo/core';

export default function Page() {
  return (
    <ProductEngine 
      productId="investment" 
      title="Investment Co-Pilot" 
      description="AI Investment Co-Pilot" 
    />
  );
}
