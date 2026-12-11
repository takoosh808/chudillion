import Link from "next/link";
import { Sprite } from "./components/Sprite";
import { DayNumber } from "./components/DayNumber";

// Static page: served from the CDN, works even if every function is down.
export default function Home() {
  return (
    <>
      <section className="board" aria-labelledby="title">
        <div className="sprites" aria-hidden>
          <Sprite name="fries" /> <Sprite name="bigburger" size={64} /> <Sprite name="drink" />
        </div>
        <h1 id="title">MC DAILY</h1>
        <p className="order-no"><DayNumber /></p>
        <ol className="rules">
          <li><span className="price">1</span><span>Seven fast food trivia questions, 25 seconds each.</span></li>
          <li><span className="price">2</span><span>The rarer your answer, the more cash goes on your tray.</span></li>
          <li><span className="price">3</span><span>Tray cash is only yours once you check out by answering a fact question. Miss it and the tray is gone.</span></li>
          <li><span className="price">4</span><span>Spend what you banked on an order and put it on the Wall.</span></li>
        </ol>
      </section>
      <Link className="btn big" href="/play">Start today&apos;s shift</Link>
      <nav className="link-row" aria-label="More">
        <Link href="/wall">See the Wall</Link>
      </nav>
    </>
  );
}
