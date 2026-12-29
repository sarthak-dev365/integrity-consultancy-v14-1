'use client';
import { usePathname } from 'next/navigation';
import { useEffect,useRef } from 'react';
export default function PageMetrics(){const path=usePathname(),last=useRef('');useEffect(()=>{if(last.current===path)return;last.current=path;fetch('/api/metrics',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({path}),keepalive:true}).catch(()=>{});},[path]);return null;}
