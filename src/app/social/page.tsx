import Link from 'next/link';

export default function SocialPage() {
  return (
    <div className="cinema-container catalog-page">
      <header className="catalog-header"><div><h1 className="cinema-page-title">Social</h1>
        <p>Invite friends to vote on what to watch together.</p></div></header>
      <Link href="/watch-party" className="cinema-button cinema-button-primary">Start a watch party vote</Link>
    </div>
  );
}
