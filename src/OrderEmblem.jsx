import React from 'react';

// Hydra family heraldry: three serpent heads united by one bloodline.
export default function OrderEmblem({className=''}) {
 return <svg className={className} viewBox="0 0 64 72" fill="none" aria-hidden="true" focusable="false">
  <path d="M32 2 59 15V49L32 69 5 49V15Z" stroke="currentColor" strokeWidth="2"/>
  <path d="M32 8 52 19V45L32 61 12 45V19Z" stroke="currentColor" strokeWidth=".8" opacity=".5"/>
  <path d="M32 52V30M32 40 19 31M32 40 45 31" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
  <path d="M27 30 25 21 30 16 35 20 37 29 32 34Z" fill="currentColor"/>
  <path d="M13 31 10 22 15 17 21 19 25 28 20 34Z" fill="currentColor"/>
  <path d="M39 28 43 19 49 17 54 22 51 31 44 34Z" fill="currentColor"/>
  <path d="M30 23h2M17 24h2M46 24h2" stroke="#b63d50" strokeWidth="2.5" strokeLinecap="round"/>
  <path d="M22 53 32 61 42 53" stroke="#b63d50" strokeWidth="2"/>
 </svg>;
}
