"use client";
import { useState } from "react";
import { AuthForm } from "./AuthForm";
import { logOut, useMe } from "./account";

// Home screen and end of a Run: who you are and your saved cash. Guests can open the sign-in form from here.
export function AccountBar() {
  const { me, ready } = useMe();
  const [open, setOpen] = useState(false);
  if (!ready || !me) return null;
  if (!me.guest) return (
    <p className="account-bar">
      <span>{me.username}: ${me.cash} saved</span>
      <button className="link-btn" onClick={logOut}>Log out</button>
    </p>
  );
  return (
    <>
      <p className="account-bar">
        <span>{me.username}: ${me.cash}, saved in this browser only</span>
        <button className="link-btn" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? "Not now" : "Sign in to save"}</button>
      </p>
      {open && <AuthForm />}
    </>
  );
}
