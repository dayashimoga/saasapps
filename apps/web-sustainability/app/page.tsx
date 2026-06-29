'use client';
import React from 'react';
import { ProductEngine } from '@monorepo/core';

export default function Page() {
  return (
    <ProductEngine 
      productId="sustainability" 
      title="Sustainability Tracker" 
      description="Sustainability Tracker" 
    />
  );
}
