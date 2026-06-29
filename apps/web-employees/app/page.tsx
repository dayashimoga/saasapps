'use client';
import React from 'react';
import { ProductEngine } from '@monorepo/core';

export default function Page() {
  return (
    <ProductEngine 
      productId="employees" 
      title="Digital Employees" 
      description="Autonomous Digital Employees" 
    />
  );
}
