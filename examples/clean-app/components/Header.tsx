import Link from "next/link";

export function Header() {
  return (
    <header>
      <Link href="/">Learn with us</Link>
      <nav>
        <Link href="/courses">Courses</Link>
        <Link href="/account">Account</Link>
      </nav>
    </header>
  );
}
