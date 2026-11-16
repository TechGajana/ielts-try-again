import Image from 'next/image';

export default function InstituteLogo({
  logoUrl,
  instituteName,
}: {
  logoUrl?: string | null;
  instituteName?: string | null;
}) {
  if (!logoUrl) {
    return (
      <Image
        src="/try-again-logo.png"
        alt="Try Again — Your IELTS partner"
        width={2172}
        height={724}
        className="h-10 w-auto max-w-40 object-contain"
      />
    );
  }

  // eslint-disable-next-line @next/next/no-img-element -- signed institute logo URL
  return <img src={logoUrl} alt={`${instituteName || 'Institute'} logo`} className="h-10 w-auto max-w-40 object-contain" />;
}
