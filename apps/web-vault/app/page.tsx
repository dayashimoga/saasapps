'use client';
import React from 'react';
import { ProductEngine } from '@monorepo/core';

export default function Page() {
  return (
    <ProductEngine 
      productId="vault" 
      title="Data Vault" 
      description="Personal Data Vault" 
    />
  );
}
