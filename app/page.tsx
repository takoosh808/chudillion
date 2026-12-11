import Link from "next/link";
import { Sprite } from "./components/Sprite";
import { DayNumber } from "./components/DayNumber";
import { SoundToggle } from "./components/SoundToggle";

// Static page: served from the CDN, works even if every function is down.
export default function Home() {
  return (
    <>
      <section className="board" aria-labelledby="title">
        <div className="sprites" aria-hidden>
          <Sprite name="fries" /> <Sprite name="bigburger" size={72} /> <Sprite name="drink" />
        </div>
        <h1 id="title">FLIPPIN</h1>
        <p className="order-no"><DayNumber /></p>
        <ol className="rules">
          <li><span className="price">1</span><span>Seven fast food trivia questions, 25 seconds each. Wrong guesses cost a second.</span></li>
          <li><span className="price">2</span><span>The rarer your answer, the more cash lands on your tray.</span></li>
          <li><span className="price">3</span><span>Check out by nailing a fact question to bank it. Miss, and the tray hits the floor.</span></li>
          <li><span className="price">4</span><span>Spend your bank on an order and show it off on the Wall.</span></li>
        </ol>
      </section>
      <div className="title-actions">
        <Link className="btn big press-start" href="/play">▶ Press start</Link>
        <div className="link-row">
          <Link className="btn secondary" href="/wall">The Wall</Link>
          <SoundToggle />
        </div>
      </div>
    </>
  );
}
