'use client';
import Link from 'next/link';
export default function ErrorPage({reset}:{reset:()=>void}) { return <main className="container account-page"><h1>Pagina nu poate fi încărcată momentan.</h1><p>Serviciul este temporar indisponibil. Reîncearcă în câteva momente.</p><button className="primary" onClick={reset}>Încearcă din nou</button> <Link className="outline" href="/">Acasă</Link></main>; }
