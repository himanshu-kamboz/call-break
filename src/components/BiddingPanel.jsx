import React, { useState } from 'react';
import {
  FINAL_BID_MIN,
  MAX_BID,
  SUIT_NAMES,
  SUIT_SYMBOLS,
} from '../game/constants.js';

/**
 * Phase 4 interface where each player submits their final playing bid (2 to 13)
 * after evaluating their full 13-card hand and the locked trump suit.
 */
export default function BiddingPanel({
  bidding,
  players,
  trumpSuit,
  isHumanTurn,
  onSubmitBid,
}) {
  const [selectedBid, setSelectedBid] = useState(3);
  const currentBidderName =
    bidding.currentBidder !== null ? players[bidding.currentBidder]?.name : '';

  const bidNumbers = [];
  for (let i = FINAL_BID_MIN; i <= MAX_BID; i += 1) {
    bidNumbers.push(i);
  }

  return (
    <div className="table-modal-card" role="region" aria-label="Final bidding">
      <div className="table-modal-card__header">
        <span className="table-modal-card__eyebrow">
          Phase 4 • Trump Locked: {SUIT_SYMBOLS[trumpSuit]} {SUIT_NAMES[trumpSuit]}
        </span>
        <h2 className="table-modal-card__title">Final Trick Bid</h2>
        <p className="table-modal-card__subtitle">
          Evaluate your 13 cards and call how many tricks you expect to win ({FINAL_BID_MIN}–{MAX_BID}).
        </p>
      </div>

      <div className="bidding-progress">
        {players.map((p, idx) => (
          <div
            key={p.id}
            className={`bidding-progress__item ${
              bidding.currentBidder === idx ? 'bidding-progress__item--active' : ''
            }`}
          >
            <span className="bidding-progress__name">{p.name}</span>
            <span className="bidding-progress__val">
              {bidding.bids[idx] !== null ? bidding.bids[idx] : '…'}
            </span>
          </div>
        ))}
      </div>

      {!isHumanTurn ? (
        <div className="table-modal-card__waiting">
          <span className="pulse-dot" />
          <span>Waiting for <strong>{currentBidderName}</strong> to submit final bid…</span>
        </div>
      ) : (
        <div className="auction-controls">
          <div className="bid-chips bid-chips--grid">
            {bidNumbers.map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setSelectedBid(num)}
                className={`bid-chip ${selectedBid === num ? 'bid-chip--selected' : ''}`}
              >
                {num}
              </button>
            ))}
          </div>

          <div className="auction-controls__actions">
            <button
              type="button"
              className="btn btn--primary btn--full"
              onClick={() => onSubmitBid(selectedBid)}
            >
              Lock Final Bid: {selectedBid} {selectedBid === 1 ? 'Trick' : 'Tricks'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
