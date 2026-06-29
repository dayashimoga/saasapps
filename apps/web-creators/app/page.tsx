'use client';
import React from 'react';
import { ProductEngine } from '@monorepo/core';

export default function Page() {
  return (
    <ProductEngine 
      productId="creators" 
      title="Creator Payments" 
      description="Creator Micro-Payment Platform" 
    />
  );
}
