/**
 * Core constants and action identifiers for the Call Break game engine.
 */

export const SUITS = ['spades', 'hearts', 'clubs', 'diamonds'];

export const SUIT_SYMBOLS = {
  spades: '♠',
  hearts: '♥',
  clubs: '♣',
  diamonds: '♦',
};

export const SUIT_NAMES = {
  spades: 'Spades',
  hearts: 'Hearts',
  clubs: 'Clubs',
  diamonds: 'Diamonds',
};

export const SUIT_ORDER = {
  spades: 0,
  hearts: 1,
  clubs: 2,
  diamonds: 3,
};

export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

export const RANK_VALUES = {
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  '10': 10,
  J: 11,
  Q: 12,
  K: 13,
  A: 14,
};

export const RANK_NAMES = {
  '2': '2',
  '3': '3',
  '4': '4',
  '5': '5',
  '6': '6',
  '7': '7',
  '8': '8',
  '9': '9',
  '10': '10',
  J: 'Jack',
  Q: 'Queen',
  K: 'King',
  A: 'Ace',
};

export const PLAYER_COUNT = 4;
export const CARDS_PER_PLAYER = 13;
export const FIRST_DEAL_COUNT = 5;
export const SECOND_DEAL_COUNT = 8;
export const TOTAL_TRICKS = 13;

export const DEFAULT_TRUMP_SUIT = 'spades';
export const FIRST_AUCTION_MIN_BID = 5;
export const SECOND_AUCTION_MIN_BID = 10;
export const FINAL_BID_MIN = 2;
export const MAX_BID = 13;

export const BOT_DIFFICULTIES = ['beginner', 'intermediate', 'advanced'];

export const GAME_STATUS = {
  WAITING: 'waiting',
  FIRST_FIVE_DEALT: 'first_five_dealt',
  FIRST_AUCTION: 'first_auction',
  REMAINING_DEALT: 'remaining_dealt',
  SECOND_AUCTION: 'second_auction',
  FINAL_BIDDING: 'final_bidding',
  PLAYING: 'playing',
  TRICK_COMPLETE: 'trick_complete',
  ROUND_COMPLETE: 'round_complete',
  GAME_COMPLETE: 'game_complete',
};

export const ACTIONS = {
  START_GAME: 'START_GAME',
  DEAL_FIRST_FIVE: 'DEAL_FIRST_FIVE',
  SELECT_TRUMP: 'SELECT_TRUMP',
  PASS_TRUMP_AUCTION: 'PASS_TRUMP_AUCTION',
  RAISE_TRUMP_BID: 'RAISE_TRUMP_BID',
  COMPLETE_FIRST_AUCTION: 'COMPLETE_FIRST_AUCTION',
  DEAL_REMAINING_CARDS: 'DEAL_REMAINING_CARDS',
  START_SECOND_AUCTION: 'START_SECOND_AUCTION',
  CHALLENGE_TRUMP: 'CHALLENGE_TRUMP',
  PASS_SECOND_AUCTION: 'PASS_SECOND_AUCTION',
  COMPLETE_SECOND_AUCTION: 'COMPLETE_SECOND_AUCTION',
  SUBMIT_FINAL_BID: 'SUBMIT_FINAL_BID',
  PLAY_CARD: 'PLAY_CARD',
  COMPLETE_TRICK: 'COMPLETE_TRICK',
  COMPLETE_ROUND: 'COMPLETE_ROUND',
  START_NEXT_ROUND: 'START_NEXT_ROUND',
  RESET_GAME: 'RESET_GAME',
};

export const DEFAULT_PLAYERS = [
  { id: 0, name: 'You', isHuman: true, avatar: 'player' },
  { id: 1, name: 'Elena', isHuman: false, avatar: 'bot-1' },
  { id: 2, name: 'Marcus', isHuman: false, avatar: 'bot-2' },
  { id: 3, name: 'Priya', isHuman: false, avatar: 'bot-3' },
];
