import React from 'react';

/**
 * Concise rules guide explaining the two-stage trump auction, final bidding,
 * trick-taking, and Call Break scoring.
 */
export default function HowToPlayModal({ onClose }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Game rules">
      <div className="modal-card rules-modal">
        <div className="modal-card__header">
          <h2>How to Play Call Break</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close rules">
            ✕
          </button>
        </div>

        <div className="rules-content">
          <section>
            <h3>1. First Five Cards & First Trump Auction</h3>
            <p>
              Each player receives <strong>5 cards</strong>. Players take turns bidding to choose the trump suit, starting at a minimum of <strong>5</strong> (up to 13). You can raise your own suit when the turn returns, or pass (passed players cannot re-enter). If everyone passes, <strong>Spades (♠)</strong> becomes trump automatically.
            </p>
          </section>

          <section>
            <h3>2. Remaining 8 Cards & Second Trump Auction</h3>
            <p>
              The remaining <strong>8 cards</strong> are dealt (13 cards each). Players may now challenge and change the current trump suit by choosing a <strong>new suit</strong> with a bid between <strong>10 and 13</strong>. If nobody challenges, the original trump stands.
            </p>
          </section>

          <section>
            <h3>3. Final Trick Bidding</h3>
            <p>
              Once trump is locked, every player evaluates their 13-card hand and submits their playing bid (<strong>2 to 13</strong>). Final bidding is completely separate from both trump auctions.
            </p>
          </section>

          <section>
            <h3>4. Playing 13 Tricks</h3>
            <p>
              Follow the leading suit whenever possible. If void in that suit, you may play any card including trump. Highest trump wins the trick; otherwise, highest card of the leading suit wins. The winner leads the next trick.
            </p>
          </section>

          <section>
            <h3>5. Scoring</h3>
            <ul>
              <li>
                <strong>Met or exceeded bid:</strong> <code>Bid + (Tricks − Bid) × 0.1</code> (e.g. Bid 3, Win 5 = <code>3.2</code>)
              </li>
              <li>
                <strong>Missed bid:</strong> <code>−Bid</code> (e.g. Bid 3, Win 2 = <code>−3</code>)
              </li>
            </ul>
          </section>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn--primary" onClick={onClose}>
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
