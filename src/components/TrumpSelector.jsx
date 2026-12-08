import React, { useState } from 'react';
import {
  MAX_BID,
  SUITS,
  SUIT_NAMES,
  SUIT_SYMBOLS,
} from '../game/constants.js';
import {
  getFirstAuctionMinBid,
  getSecondAuctionMinBid,
} from '../game/trumpAuction.js';

/**
 * Interactive panel for both the First Trump Auction (5-card phase)
 * and the Second Trump Auction (13-card challenge phase).
 */
export default function TrumpSelector({
  phase, // 'first' | 'second'
  auction,
  players,
  isHumanTurn,
  onSelectTrump,
  onRaiseTrumpBid,
  onPassFirstAuction,
  onChallengeTrump,
  onPassSecondAuction,
}) {
  const isFirst = phase === 'first';
  const minBid = isFirst
    ? getFirstAuctionMinBid(auction)
    : getSecondAuctionMinBid(auction);

  const humanFirstStatus = isFirst ? auction.playerStatus[0] : null;
  const isRaisingExistingSuit = Boolean(
    isFirst && humanFirstStatus?.hasBid && !humanFirstStatus?.passed
  );
  const lockedRaiseSuit = isRaisingExistingSuit ? humanFirstStatus.suit : null;

  const availableSuits = isFirst
    ? SUITS
    : SUITS.filter((s) => s !== auction.currentSuit);

  const [selectedSuit, setSelectedSuit] = useState(
    lockedRaiseSuit || availableSuits[0] || 'spades'
  );
  const [bidValue, setBidValue] = useState(minBid);

  const effectiveSuit =
    lockedRaiseSuit ||
    (availableSuits.includes(selectedSuit) ? selectedSuit : availableSuits[0] || 'spades');
  const effectiveBid =
    bidValue >= minBid && bidValue <= MAX_BID ? bidValue : minBid;

  const currentBidderName =
    auction.currentBidder !== null ? players[auction.currentBidder]?.name : '';

  const currentLeaderName = isFirst
    ? auction.highestBidder !== null
      ? players[auction.highestBidder]?.name
      : null
    : auction.currentHolder !== null
      ? players[auction.currentHolder]?.name
      : null;

  const handleConfirm = () => {
    if (!isHumanTurn || minBid > MAX_BID) return;
    if (isFirst) {
      if (isRaisingExistingSuit) {
        onRaiseTrumpBid(effectiveBid);
      } else {
        onSelectTrump(effectiveSuit, effectiveBid);
      }
    } else {
      onChallengeTrump(effectiveSuit, effectiveBid);
    }
  };

  const bidOptions = [];
  for (let b = minBid; b <= MAX_BID; b += 1) {
    bidOptions.push(b);
  }

  return (
    <div className="table-modal-card" role="region" aria-label="Trump auction">
      <div className="table-modal-card__header">
        <span className="table-modal-card__eyebrow">
          {isFirst ? 'Phase 1 • First 5 Cards' : 'Phase 3 • Full 13-Card Hand'}
        </span>
        <h2 className="table-modal-card__title">
          {isFirst ? 'First Trump Auction' : 'Second Trump Auction (Challenge)'}
        </h2>
      </div>

      <div className="auction-summary">
        {isFirst ? (
          <>
            <div className="auction-summary__item">
              <span className="auction-summary__label">Highest Bid</span>
              <span className="auction-summary__value">
                {auction.highestBid > 0
                  ? `${auction.highestBid} (${SUIT_SYMBOLS[auction.selectedSuit]} ${SUIT_NAMES[auction.selectedSuit]})`
                  : 'None yet (Min 5)'}
              </span>
            </div>
            <div className="auction-summary__item">
              <span className="auction-summary__label">Leading Bidder</span>
              <span className="auction-summary__value">{currentLeaderName || '—'}</span>
            </div>
          </>
        ) : (
          <>
            <div className="auction-summary__item">
              <span className="auction-summary__label">Current Trump</span>
              <span className="auction-summary__value">
                {SUIT_SYMBOLS[auction.currentSuit]} {SUIT_NAMES[auction.currentSuit]}
                {currentLeaderName ? ` (${currentLeaderName})` : ' (Default)'}
              </span>
            </div>
            <div className="auction-summary__item">
              <span className="auction-summary__label">Challenge Min</span>
              <span className="auction-summary__value">
                {auction.highestBid > 0
                  ? `${minBid} (Current: ${auction.highestBid})`
                  : '10'}
              </span>
            </div>
          </>
        )}
      </div>

      {!isHumanTurn ? (
        <div className="table-modal-card__waiting">
          <span className="pulse-dot" />
          <span>Waiting for <strong>{currentBidderName}</strong> to decide…</span>
        </div>
      ) : (
        <div className="auction-controls">
          <div className="auction-controls__section">
            <span className="auction-controls__label">
              {isRaisingExistingSuit
                ? `Your Selected Suit (Locked): ${SUIT_SYMBOLS[lockedRaiseSuit]} ${SUIT_NAMES[lockedRaiseSuit]}`
                : isFirst
                  ? 'Select Trump Suit'
                  : 'Choose New Trump Suit'}
            </span>
            <div className="suit-grid">
              {SUITS.map((suit) => {
                const isRed = suit === 'hearts' || suit === 'diamonds';
                const disabledSuit =
                  (isRaisingExistingSuit && suit !== lockedRaiseSuit) ||
                  (!isFirst && suit === auction.currentSuit);
                const isSelected = effectiveSuit === suit;

                return (
                  <button
                    key={suit}
                    type="button"
                    disabled={disabledSuit}
                    onClick={() => setSelectedSuit(suit)}
                    className={`suit-btn ${isRed ? 'suit-btn--red' : 'suit-btn--black'} ${
                      isSelected ? 'suit-btn--selected' : ''
                    }`}
                  >
                    <span className="suit-btn__symbol">{SUIT_SYMBOLS[suit]}</span>
                    <span className="suit-btn__name">{SUIT_NAMES[suit]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="auction-controls__section">
            <span className="auction-controls__label">
              {isFirst ? 'Auction Bid' : 'Challenge Bid'} ({minBid}–{MAX_BID})
            </span>
            <div className="bid-chips">
              {bidOptions.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setBidValue(val)}
                  className={`bid-chip ${effectiveBid === val ? 'bid-chip--selected' : ''}`}
                >
                  {val}
                </button>
              ))}
            </div>
          </div>

          <div className="auction-controls__actions">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={isFirst ? onPassFirstAuction : onPassSecondAuction}
            >
              Pass
            </button>
            <button
              type="button"
              className="btn btn--primary"
              disabled={minBid > MAX_BID}
              onClick={handleConfirm}
            >
              {isFirst
                ? isRaisingExistingSuit
                  ? `Raise to ${effectiveBid}`
                  : `Select ${SUIT_SYMBOLS[effectiveSuit]} (${effectiveBid})`
                : `Challenge ${SUIT_SYMBOLS[effectiveSuit]} (${effectiveBid})`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
