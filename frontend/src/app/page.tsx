'use client';
export const dynamic = 'force-dynamic'; 
import React, { useEffect, useState } from 'react';
import Header from './components/Header'
import Hero from './components/Hero'
import Features from './components/Features'
import Footer from './components/Footer'
import SoilForm from './components/SoilForm';

export default function Home() {
  useEffect(() => {
    fetch('http://localhost:3001/soil')
      .then(res => res.json())
      .then(data => console.log(data))
      .catch(err => console.error('Failed to fetch soil data', err));
  }, []);

  return (
    <main>
      <Header />
      <Hero />
      <Features />
      <Footer />
    </main>
  );
}
