import Link from 'next/link';
import Image from 'next/image';
export function Logo() {
  return <Link href="/" className="logo" aria-label="TicFix — Acasă">
    <span className="logo-viewport" aria-hidden="true">
      <Image className="logo-asset logo-asset-light" src="/ticfix-wordmark-light.png" alt="" width={2172} height={724} sizes="(max-width: 600px) 212px, 264px" quality={90} loading="eager" />
      <Image className="logo-asset logo-asset-dark" src="/ticfix-wordmark-dark.png" alt="" width={2172} height={724} sizes="(max-width: 600px) 212px, 264px" quality={90} loading="eager" />
    </span>
  </Link>;
}
