'use client';
import React from 'react';
import { ProductEngine } from '@monorepo/core';

export default function Page() {
  return (
    <ProductEngine 
      productId="feedback" 
      title="Feedback Intel" 
      description="Customer Feedback Intelligence Platform" 
    />
  );
}
