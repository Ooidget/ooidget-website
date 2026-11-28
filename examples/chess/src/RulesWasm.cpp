// The rules' C interface for the web page (chess.wasm): positions in and out as FEN, moves as UCI, answers as JSON text in one
// buffer the page reads - the same rules the native app plays by.
//   chess_buffer()               where the page writes its input (a FEN, a move) and reads the answer: 4096 bytes
//   chess_legal()                the buffer's position's legal moves: [[from, to, promo, double, enPassant, castle], ...]
//   chess_play()                 the buffer's "FEN|uci": the position after it, as a FEN (empty: not a legal move)
//   chess_attackers(s, byWhite)  the buffer's position: the squares of byWhite's pieces attacking s, [s, ...]
//   chess_start()                the starting position, as a FEN
// Each returns the answer's length in bytes.
#include "Rules.h"
#include <cstring>
#include <string>

using namespace chess;

namespace {
char buffer[4096];
int answer(const std::string& s) { const size_t n = s.size() < sizeof buffer - 1 ? s.size() : sizeof buffer - 1; std::memcpy(buffer, s.data(), n); buffer[n] = 0; return (int)n; }
}

extern "C" {
__attribute__((export_name("chess_buffer"))) char* chess_buffer() { return buffer; }

__attribute__((export_name("chess_start"))) int chess_start() { return answer(fen(startPosition())); }

__attribute__((export_name("chess_legal"))) int chess_legal()
{
    Position g; if (!fromFen(buffer, g)) return answer("[]");
    std::string o = "[";
    for (const Move& m : legalMoves(g)) {
        if (o.size() > 1) o += ',';
        o += '[' + std::to_string(m.from) + ',' + std::to_string(m.to) + ',' + (m.promo ? "\"" + std::string(1, m.promo) + "\"" : "\"\"")
           + ',' + (m.dbl ? "1" : "0") + ',' + (m.enPassant ? "1" : "0") + ',' + (m.castle ? "\"" + std::string(1, m.castle) + "\"" : "\"\"") + ']';
    }
    return answer(o + "]");
}

__attribute__((export_name("chess_play"))) int chess_play()
{
    const std::string in(buffer); const size_t bar = in.find('|'); Position g;
    if (bar == std::string::npos || !fromFen(in.substr(0, bar), g)) return answer("");
    const std::string u = in.substr(bar + 1);
    for (const Move& m : legalMoves(g)) if (uci(m) == u) return answer(fen(play(g, m)));
    return answer("");
}

__attribute__((export_name("chess_attackers"))) int chess_attackers(int s, int byWhite)
{
    Position g; if (!fromFen(buffer, g) || s < 0 || s > 63) return answer("[]");
    std::string o = "[";
    for (int q : attackers(g, s, byWhite != 0)) { if (o.size() > 1) o += ','; o += std::to_string(q); }
    return answer(o + "]");
}
}
