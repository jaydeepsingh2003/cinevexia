import Link from 'next/link';

export default function SocialPage() {
  return (
    <div className="cinema-container catalog-page">
      <header className="catalog-header"><div><h1 className="cinema-page-title">Social</h1>
        <p>Browse movies and TV shows to share with friends.</p></div></header>
      <Link href="/discover" className="cinema-button cinema-button-primary">Discover titles</Link>
    </div>
  );
}
