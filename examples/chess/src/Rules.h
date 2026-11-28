// The chess example's rules, in C++ - the same code native (the Windows demo) and on the web (chess.wasm): squares 0..63, a1 = 0,
// h8 = 63; pieces as FEN letters (white upper case, 0 an empty square).
#pragma once
#include <array>
#include <cstdint>
#include <string>
#include <vector>

namespace chess {

struct Position {
    std::array<char, 64> b{};   // (a piece's FEN letter, or 0)
    bool white = true;          // (white to move)
    std::string castle = "KQkq";
    int ep = -1;                // (the square a pawn passed over, two forward last move: en passant's)
    int half = 0, full = 1;     // (half moves since a capture or a pawn's move; the move's number)
};
struct Move {
    int from = 0, to = 0;
    char promo = 0;             // (q r b n: what a pawn on the last rank becomes)
    bool dbl = false, enPassant = false;
    char castle = 0;            // (k: the king's side, q: the queen's)
    bool operator==(const Move& o) const { return from == o.from && to == o.to && promo == o.promo; }
};

Position startPosition();
inline bool isWhite(char p) { return p >= 'A' && p <= 'Z'; }
inline char upper(char p) { return p >= 'a' && p <= 'z' ? char(p - 32) : p; }
std::string squareName(int s);
int squareOf(const char* name);   // ("e4" -> 28; -1 not one)
// (the squares of byWhite's pieces attacking s - stopping at the first, with first)
std::vector<int> attackers(const Position& g, int s, bool byWhite, bool first = false);
bool attacked(const Position& g, int s, bool byWhite);
int kingOf(const Position& g, bool white);
std::vector<Move> legalMoves(const Position& g);   // (every move the side to play may make: its king not left attacked)
Position play(const Position& g, const Move& m);     // (the position after it)
std::string fen(const Position& g);
std::string uci(const Move& m);                      // ("e2e4", "e7e8q")
bool fromFen(const std::string& f, Position& g);     // (false: not a FEN)
uint64_t perft(const Position& g, int depth);        // (the leaves of the tree depth moves deep: the rules' check)

}
