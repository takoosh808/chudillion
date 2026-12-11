"use client";
import Link from "next/link";
import { logOut, useMe } from "./account";

// Home screen strip: who you are and your saved cash, or a nudge to sign in.
export function AccountBar() {
  const { me, ready } = useMe();
  if (!ready) return null;
  return (
    <p className="account-bar">
      {me ? (
        <>
          <span>{me.username}: ${me.cash} saved</span>
          <button className="link-btn" onClick={logOut}>Log out</button>
        </>
      ) : (
        <Link href="/play">Sign in or make an account to play</Link>
      )}
    </p>
  );
}
