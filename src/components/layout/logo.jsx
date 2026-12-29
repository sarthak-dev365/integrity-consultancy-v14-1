import Link from 'next/link';
import Image from 'next/image';
export function Logo({brand={name:'Integrity Consultancy',tagline:'Connecting talent. Building institutions.',logo:'/branding/ic-shield-modern.webp'},onClick}){return <Link href="/" onClick={onClick} className="brand-logo ic-brand" aria-label={brand.name+' home'}><Image src={brand.logo} alt="" width={64} height={64} priority unoptimized={brand.logo.startsWith('/api/')}/><span className="ic-brand-word"><strong>{brand.name.split(' ')[0]}</strong><small>{brand.name.split(' ').slice(1).join(' ')}</small></span></Link>;}
