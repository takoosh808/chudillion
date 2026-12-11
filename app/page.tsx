import Link from "next/link";
import { Sprite } from "./components/Sprite";
import { DayNumber } from "./components/DayNumber";
import { SoundToggle } from "./components/SoundToggle";
import { BuddyCard } from "./components/Buddy";
import { AccountBar } from "./components/AccountBar";
import { DevTools } from "./components/DevTools";

// Static page: served from the CDN, works even if every function is down.
export default function Home() {
  return (
    <>
      <section className="board" aria-labelledby="title">
        <div className="sprites" aria-hidden>
          <Sprite name="fries" /> <Sprite name="bigburger" size={72} /> <Sprite name="drink" />
        </div>
        <h1 id="title">CHUDILLION</h1>
        <p className="order-no"><DayNumber /></p>
        <ol className="rules">
          <li><span className="price">1</span><span>Seven chud trivia questions, 25 seconds each. Wrong guesses cost a second.</span></li>
          <li><span className="price">2</span><span>The rarer your answer, the bigger the treat for your Buddy: 10 calories up to 200.</span></li>
          <li><span className="price">3</span><span>Three trivia questions pay cash. Right answers only, no risk.</span></li>
          <li><span className="price">4</span><span>Spend cash on food or things to wear, and show your order off on the Wall.</span></li>
        </ol>
      </section>
      <AccountBar />
      <BuddyCard />
      <DevTools />
      <div className="title-actions">
        <Link className="btn big press-start" href="/play">▶ Press start</Link>
        <div className="link-row">
          <Link className="btn secondary" href="/wall">The Wall</Link>
          <Link className="btn secondary" href="/shop">Shop</Link>
          <SoundToggle />
        </div>
      </div>
    </>
  );
}
