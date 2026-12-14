import Link from "next/link";

export default function NotFound() {
  return (
    <div className="vk-empty" style={{ margin: "2rem auto", maxWidth: 520 }}>
      <i className="fa-solid fa-compass" aria-hidden="true" />
      <h3>Page not found</h3>
      <p>The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
      <Link href="/" className="btn btn-primary">
        <i className="fa-solid fa-house" aria-hidden="true" />
        Back to home
      </Link>
    </div>
  );
}