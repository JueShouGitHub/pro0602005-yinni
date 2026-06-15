import React, { useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// ─── Word bank (5-letter words) ───────────────────────────────────────────────
const WORDS = [
  'APPLE', 'BRAIN', 'CRANE', 'DANCE', 'EARTH', 'FLAME', 'GRACE', 'HEART', 'IVORY',
  'JOINT', 'KNEEL', 'LIGHT', 'MAGIC', 'NERVE', 'OCEAN', 'PIANO', 'QUEEN', 'RIVER',
  'STONE', 'TIGER', 'ULTRA', 'VOICE', 'WATER', 'XENON', 'YOUNG', 'ZEBRA', 'ALPHA',
  'BRAVE', 'CHESS', 'DRIVE', 'EAGLE', 'FROST', 'GLOBE', 'HORSE', 'INDEX', 'JEWEL',
  'KNIFE', 'LEMON', 'MAPLE', 'NINJA', 'OLIVE', 'PAINT', 'QUILL', 'RAVEN', 'STORM',
  'TRACE', 'UNITY', 'VIOLA', 'WHEAT', 'EXILE', 'YACHT', 'ZONES', 'BLAZE', 'CLOUD',
  'DREAM', 'EIGHT', 'FAITH', 'GIANT', 'HONEY', 'IMAGE', 'JUDGE', 'LAYER', 'MONTH',
  'NIGHT', 'OZONE', 'PRISM', 'QUIET', 'RADIO', 'SWORD', 'TOWER', 'UNDER', 'VIDEO',
];

// ─── Config ───────────────────────────────────────────────────────────────────
const WORD_LEN = 5;
const MAX_GUESSES = 6;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// ─── Types ────────────────────────────────────────────────────────────────────
type LetterState = 'correct' | 'present' | 'absent' | 'unused';

interface GuessRow {
  letters: string[];
  states: LetterState[];
  submitted: boolean;
}

interface GS {
  secret: string;
  rows: GuessRow[];
  currentRow: number;
  currentCol: number;
  phase: 'playing' | 'won' | 'lost';
  letterMap: Record<string, LetterState>;
  wins: number; losses: number;
  streak: number; best: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const randWord = () => WORDS[Math.floor(Math.random() * WORDS.length)];

const makeRows = (): GuessRow[] =>
  Array.from({ length: MAX_GUESSES }, () => ({
    letters: Array(WORD_LEN).fill(''),
    states: Array(WORD_LEN).fill('unused' as LetterState),
    submitted: false,
  }));

const scoreGuess = (guess: string[], secret: string): LetterState[] => {
  const result: LetterState[] = Array(WORD_LEN).fill('absent');
  const sCopy = secret.split('');
  const gCopy = [...guess];

  // Correct first
  for (let i = 0; i < WORD_LEN; i++) {
    if (gCopy[i] === sCopy[i]) {
      result[i] = 'correct';
      sCopy[i] = '_';
      gCopy[i] = '*';
    }
  }
  // Present
  for (let i = 0; i < WORD_LEN; i++) {
    if (gCopy[i] === '*') continue;
    const j = sCopy.indexOf(gCopy[i]);
    if (j !== -1) { result[i] = 'present'; sCopy[j] = '_'; }
  }
  return result;
};

const fresh = (wins = 0, losses = 0, streak = 0, best = 0): GS => ({
  secret: randWord(),
  rows: makeRows(),
  currentRow: 0,
  currentCol: 0,
  phase: 'playing',
  letterMap: {},
  wins, losses, streak, best,
});

// ─── Color scheme ─────────────────────────────────────────────────────────────
const STATE_BG: Record<LetterState, string> = {
  correct: '#2ecc71',
  present: '#f5c542',
  absent: '#3a3a5a',
  unused: 'transparent',
};
const STATE_BORDER: Record<LetterState, string> = {
  correct: '#2ecc71',
  present: '#f5c542',
  absent: '#555577',
  unused: '#2d2d5a',
};

// ─── Component ────────────────────────────────────────────────────────────────
export default function WordleGame() {
  const [g, setG] = useState<GS>(fresh());

  const typeLetter = useCallback((letter: string) => {
    setG(prev => {
      if (prev.phase !== 'playing' || prev.currentCol >= WORD_LEN) return prev;
      const rows = prev.rows.map((r, ri) => {
        if (ri !== prev.currentRow) return r;
        const letters = [...r.letters];
        letters[prev.currentCol] = letter;
        return { ...r, letters };
      });
      return { ...prev, rows, currentCol: prev.currentCol + 1 };
    });
  }, []);

  const deleteLetter = useCallback(() => {
    setG(prev => {
      if (prev.phase !== 'playing' || prev.currentCol <= 0) return prev;
      const col = prev.currentCol - 1;
      const rows = prev.rows.map((r, ri) => {
        if (ri !== prev.currentRow) return r;
        const letters = [...r.letters];
        letters[col] = '';
        return { ...r, letters };
      });
      return { ...prev, rows, currentCol: col };
    });
  }, []);

  const submit = useCallback(() => {
    setG(prev => {
      if (prev.phase !== 'playing' || prev.currentCol !== WORD_LEN) return prev;
      const row = prev.rows[prev.currentRow];
      const guess = row.letters;
      // Only allow known words (simple: always allow for playability)
      const states = scoreGuess(guess, prev.secret);
      const rows = prev.rows.map((r, ri) =>
        ri === prev.currentRow ? { ...r, states, submitted: true } : r
      );

      // Update letter map
      const letterMap = { ...prev.letterMap };
      guess.forEach((l, i) => {
        const cur = letterMap[l];
        if (states[i] === 'correct') letterMap[l] = 'correct';
        else if (states[i] === 'present' && cur !== 'correct') letterMap[l] = 'present';
        else if (!cur) letterMap[l] = 'absent';
      });

      const won = states.every(s => s === 'correct');
      const nextRow = prev.currentRow + 1;
      const lost = !won && nextRow >= MAX_GUESSES;

      const streak = won ? prev.streak + 1 : 0;
      const best = Math.max(prev.best, streak);

      return {
        ...prev, rows, letterMap,
        currentRow: nextRow,
        currentCol: 0,
        phase: won ? 'won' : lost ? 'lost' : 'playing',
        wins: won ? prev.wins + 1 : prev.wins,
        losses: lost ? prev.losses + 1 : prev.losses,
        streak, best,
      };
    });
  }, []);

  const newGame = () => setG(p => fresh(p.wins, p.losses, p.streak, p.best));

  const { rows, currentRow, currentCol, phase, secret, letterMap, wins, losses, streak, best } = g;

  const KEYS = [
    'QWERTYUIOP'.split(''),
    'ASDFGHJKL'.split(''),
    ['↵', ...'ZXCVBNM'.split(''), '⌫'],
  ];

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
        <Text style={s.title}>📝 WordTrace</Text>

        <View style={s.hud}>
          <Stat label="Wins" value={wins} color="#2ecc71" />
          <Stat label="Losses" value={losses} color="#e74c8b" />
          <Stat label="Streak" value={streak} color="#f5c542" />
          <Stat label="Best" value={best} color="#a569f5" />
        </View>

        {/* Guess grid */}
        <View style={s.grid}>
          {rows.map((row, ri) => (
            <View key={ri} style={s.guessRow}>
              {row.letters.map((letter, ci) => {
                const state = row.submitted ? row.states[ci] : 'unused';
                const isCurrent = ri === currentRow && !row.submitted;
                const hasCursor = isCurrent && ci === currentCol;
                return (
                  <View
                    key={ci}
                    style={[
                      s.letterBox,
                      { backgroundColor: STATE_BG[state], borderColor: STATE_BORDER[state] },
                      hasCursor && s.letterBoxCursor,
                      isCurrent && letter && s.letterBoxFilled,
                    ]}
                  >
                    <Text style={[
                      s.letterText,
                      row.submitted ? s.letterTextSubmitted : s.letterTextPending,
                    ]}>
                      {letter}
                    </Text>
                  </View>
                );
              })}
            </View>
          ))}
        </View>

        {/* Result */}
        {phase === 'won' && <Text style={s.resultText}>🎉 Correct! {currentRow} attempts</Text>}
        {phase === 'lost' && <Text style={[s.resultText, { color: '#e74c8b' }]}>Answer: {secret}</Text>}

        {/* Keyboard */}
        {phase === 'playing' && (
          <View style={s.keyboard}>
            {KEYS.map((row, ri) => (
              <View key={ri} style={s.keyRow}>
                {row.map(key => {
                  const isAction = key === '↵' || key === '⌫';
                  const state = !isAction ? (letterMap[key] ?? 'unused') : 'unused';
                  return (
                    <TouchableOpacity
                      key={key}
                      style={[
                        s.key,
                        isAction && s.keyAction,
                        { backgroundColor: isAction ? '#2d2d5a' : STATE_BG[state] },
                        { borderColor: isAction ? '#3d3d6a' : STATE_BORDER[state] },
                      ]}
                      onPress={() => {
                        if (key === '⌫') deleteLetter();
                        else if (key === '↵') submit();
                        else typeLetter(key);
                      }}
                      activeOpacity={0.7}
                    >
                      <Text style={[s.keyText, isAction && s.keyActionText]}>{key}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </View>
        )}

        <TouchableOpacity style={s.newBtn} onPress={newGame} activeOpacity={0.7}>
          <Text style={s.newBtnText}>↺ New Word</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <View style={s.statBox}>
      <Text style={[s.statVal, { color }]}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}

const BOX = 52;

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0b0b16' },
  container: { alignItems: 'center', paddingTop: 12, paddingBottom: 32 },
  title: { fontSize: 22, color: '#2ecc71', fontWeight: 'bold', letterSpacing: 4, marginBottom: 10 },
  hud: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  statBox: { backgroundColor: '#13132a', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6, alignItems: 'center', minWidth: 58 },
  statVal: { fontSize: 15, fontWeight: 'bold', fontFamily: 'monospace' },
  statLabel: { fontSize: 9, color: '#555577', fontFamily: 'monospace' },
  grid: { gap: 5, marginBottom: 14 },
  guessRow: { flexDirection: 'row', gap: 5 },
  letterBox: {
    width: BOX, height: BOX, borderRadius: 8,
    borderWidth: 2, alignItems: 'center', justifyContent: 'center',
  },
  letterBoxCursor: { borderColor: '#3d9bff' },
  letterBoxFilled: { borderColor: '#888899' },
  letterText: { fontSize: 22, fontWeight: 'bold', fontFamily: 'monospace' },
  letterTextSubmitted: { color: '#ffffff' },
  letterTextPending: { color: '#d0d0f0' },
  resultText: { color: '#2ecc71', fontSize: 18, fontWeight: 'bold', fontFamily: 'monospace', marginBottom: 10 },
  keyboard: { gap: 5, marginBottom: 12 },
  keyRow: { flexDirection: 'row', gap: 4, justifyContent: 'center' },
  key: {
    minWidth: 30, height: 42, borderRadius: 6,
    borderWidth: 1.5, paddingHorizontal: 4,
    alignItems: 'center', justifyContent: 'center',
  },
  keyAction: { minWidth: 46 },
  keyText: { color: '#d0d0f0', fontSize: 13, fontWeight: 'bold', fontFamily: 'monospace' },
  keyActionText: { color: '#888899', fontSize: 12 },
  newBtn: { borderWidth: 1.5, borderColor: '#2ecc71', borderRadius: 8, paddingHorizontal: 28, paddingVertical: 10 },
  newBtnText: { color: '#2ecc71', fontWeight: 'bold', fontFamily: 'monospace', fontSize: 15 },
});