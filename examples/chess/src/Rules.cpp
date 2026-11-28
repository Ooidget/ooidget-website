#include "Rules.h"
#include <algorithm>
#include <cstring>

namespace chess {
namespace {
constexpr int KNIGHT[8][2] = { { 1, 2 }, { 2, 1 }, { 2, -1 }, { 1, -2 }, { -1, -2 }, { -2, -1 }, { -2, 1 }, { -1, 2 } };
constexpr int KING[8][2] = { { 1, 0 }, { 1, 1 }, { 0, 1 }, { -1, 1 }, { -1, 0 }, { -1, -1 }, { 0, -1 }, { 1, -1 } };
constexpr int ROOK[4][2] = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } }, BISHOP[4][2] = { { 1, 1 }, { 1, -1 }, { -1, 1 }, { -1, -1 } };
int at(int f, int r) { return f < 0 || f > 7 || r < 0 || r > 7 ? -1 : r * 8 + f; }
bool has(const std::string& s, char c) { return s.find(c) != std::string::npos; }
void drop(std::string& s, char c) { s.erase(std::remove(s.begin(), s.end(), c), s.end()); }
}

Position startPosition()
{
    Position g; const char* back = "RNBQKBNR";
    for (int f = 0; f < 8; ++f) { g.b[f] = back[f]; g.b[8 + f] = 'P'; g.b[48 + f] = 'p'; g.b[56 + f] = char(back[f] + 32); }
    return g;
}
std::string squareName(int s) { return std::string(1, char('a' + (s & 7))) + char('1' + (s >> 3)); }
int squareOf(const char* n) { return n && n[0] >= 'a' && n[0] <= 'h' && n[1] >= '1' && n[1] <= '8' ? (n[1] - '1') * 8 + (n[0] - 'a') : -1; }

std::vector<int> attackers(const Position& g, int s, bool byWhite, bool first)
{
    std::vector<int> out; const int f = s & 7, r = s >> 3;
    auto hit = [&](int q, const char* kinds) {
        if (q >= 0 && g.b[q] && isWhite(g.b[q]) == byWhite && std::strchr(kinds, upper(g.b[q]))) out.push_back(q);
        return first && !out.empty();
    };
    const int pawnR = byWhite ? r - 1 : r + 1;
    for (int df : { -1, 1 }) if (hit(at(f + df, pawnR), "P")) return out;
    for (auto& d : KNIGHT) if (hit(at(f + d[0], r + d[1]), "N")) return out;
    for (auto& d : KING) if (hit(at(f + d[0], r + d[1]), "K")) return out;
    for (int pass = 0; pass < 2; ++pass) for (int k = 0; k < 4; ++k) {
        const int* d = pass == 0 ? ROOK[k] : BISHOP[k]; const char* kinds = pass == 0 ? "RQ" : "BQ";
        for (int n = 1;; ++n) { const int q = at(f + d[0] * n, r + d[1] * n); if (q < 0) break; if (g.b[q]) { if (hit(q, kinds)) return out; break; } }
    }
    return out;
}
bool attacked(const Position& g, int s, bool byWhite) { return !attackers(g, s, byWhite, true).empty(); }
int kingOf(const Position& g, bool white) { for (int s = 0; s < 64; ++s) if (g.b[s] == (white ? 'K' : 'k')) return s; return -1; }

std::vector<Move> legalMoves(const Position& g)
{
    std::vector<Move> out; const bool white = g.white;
    auto add = [&](int from, int to) -> Move& { out.push_back({ from, to }); return out.back(); };
    auto foe = [&](int q) { return g.b[q] && isWhite(g.b[q]) != white; };
    for (int s = 0; s < 64; ++s) {
        const char p = g.b[s]; if (!p || isWhite(p) != white) continue;
        const int f = s & 7, r = s >> 3; const char k = upper(p);
        if (k == 'P') {
            const int dir = white ? 1 : -1, home = white ? 1 : 6, last = white ? 7 : 0, one = at(f, r + dir);
            auto promote = [&](int to) { for (char pr : { 'q', 'r', 'b', 'n' }) add(s, to).promo = pr; };
            if (one >= 0 && !g.b[one]) {
                if ((one >> 3) == last) promote(one); else add(s, one);
                const int two = at(f, r + 2 * dir); if (r == home && !g.b[two]) add(s, two).dbl = true;
            }
            for (int df : { -1, 1 }) {
                const int q = at(f + df, r + dir); if (q < 0) continue;
                if (foe(q)) { if ((q >> 3) == last) promote(q); else add(s, q); }
                else if (q == g.ep) add(s, q).enPassant = true;
            }
        } else if (k == 'N' || k == 'K') {
            for (auto& d : (k == 'N' ? KNIGHT : KING)) { const int q = at(f + d[0], r + d[1]); if (q >= 0 && (!g.b[q] || foe(q))) add(s, q); }
            if (k == 'K') {   // (castling: its rights, the squares between empty, the king not in, through or into check)
                const int row = white ? 0 : 56; const bool enemy = !white;
                if (s == row + 4 && !attacked(g, s, enemy)) {
                    if (has(g.castle, white ? 'K' : 'k') && !g.b[row + 5] && !g.b[row + 6] && !attacked(g, row + 5, enemy) && !attacked(g, row + 6, enemy)) add(s, row + 6).castle = 'k';
                    if (has(g.castle, white ? 'Q' : 'q') && !g.b[row + 3] && !g.b[row + 2] && !g.b[row + 1] && !attacked(g, row + 3, enemy) && !attacked(g, row + 2, enemy)) add(s, row + 2).castle = 'q';
                }
            }
        } else {
            auto slide = [&](const int (*dirs)[2], int n) {
                for (int k2 = 0; k2 < n; ++k2) for (int step = 1;; ++step) {
                    const int q = at(f + dirs[k2][0] * step, r + dirs[k2][1] * step); if (q < 0) break;
                    if (g.b[q]) { if (foe(q)) add(s, q); break; } add(s, q);
                }
            };
            if (k == 'R' || k == 'Q') slide(ROOK, 4);
            if (k == 'B' || k == 'Q') slide(BISHOP, 4);
        }
    }
    out.erase(std::remove_if(out.begin(), out.end(), [&](const Move& m) { const Position n = play(g, m); return attacked(n, kingOf(n, white), !white); }), out.end());
    return out;
}

Position play(const Position& g, const Move& m)
{
    Position n = g; const char p = g.b[m.from]; const bool white = g.white;
    n.b[m.to] = m.promo ? (white ? upper(m.promo) : m.promo) : p; n.b[m.from] = 0;
    if (m.enPassant) n.b[m.to + (white ? -8 : 8)] = 0;
    if (m.castle) { const int row = white ? 0 : 56; if (m.castle == 'k') { n.b[row + 5] = n.b[row + 7]; n.b[row + 7] = 0; } else { n.b[row + 3] = n.b[row]; n.b[row] = 0; } }
    auto strip = [&](int sq) { if (sq == 0) drop(n.castle, 'Q'); else if (sq == 7) drop(n.castle, 'K'); else if (sq == 56) drop(n.castle, 'q'); else if (sq == 63) drop(n.castle, 'k'); };
    if (upper(p) == 'K') { drop(n.castle, white ? 'K' : 'k'); drop(n.castle, white ? 'Q' : 'q'); }
    strip(m.from); strip(m.to);
    n.white = !white; n.ep = m.dbl ? (m.from + m.to) >> 1 : -1;
    n.half = upper(p) == 'P' || g.b[m.to] ? 0 : g.half + 1; n.full = g.full + (white ? 0 : 1);
    return n;
}

std::string fen(const Position& g)
{
    std::string o;
    for (int r = 7; r >= 0; --r) {
        int empty = 0;
        for (int f = 0; f < 8; ++f) { const char p = g.b[r * 8 + f]; if (!p) { ++empty; continue; } if (empty) { o += char('0' + empty); empty = 0; } o += p; }
        if (empty) o += char('0' + empty);
        if (r) o += '/';
    }
    o += g.white ? " w " : " b "; o += g.castle.empty() ? "-" : g.castle;
    o += ' '; o += g.ep >= 0 ? squareName(g.ep) : "-";
    return o + " " + std::to_string(g.half) + " " + std::to_string(g.full);
}
std::string uci(const Move& m) { std::string s = squareName(m.from) + squareName(m.to); if (m.promo) s += m.promo; return s; }

bool fromFen(const std::string& f, Position& g)
{
    Position n; n.b.fill(0); size_t i = 0; int r = 7, c = 0;
    for (; i < f.size() && f[i] != ' '; ++i) {
        const char ch = f[i];
        if (ch == '/') { --r; c = 0; continue; }
        if (ch >= '1' && ch <= '8') { c += ch - '0'; continue; }
        if (r < 0 || c > 7 || !std::strchr("pnbrqkPNBRQK", ch)) return false;
        n.b[r * 8 + c++] = ch;
    }
    auto word = [&]() { while (i < f.size() && f[i] == ' ') ++i; size_t j = i; while (j < f.size() && f[j] != ' ') ++j; std::string w = f.substr(i, j - i); i = j; return w; };
    const std::string side = word(), cas = word(), ep = word(), half = word(), full = word();
    if (side != "w" && side != "b") return false;
    n.white = side == "w"; n.castle = cas == "-" ? "" : cas; n.ep = ep == "-" ? -1 : squareOf(ep.c_str());
    n.half = half.empty() ? 0 : std::atoi(half.c_str()); n.full = full.empty() ? 1 : std::atoi(full.c_str());
    g = n; return true;
}

uint64_t perft(const Position& g, int depth)
{
    if (depth == 0) return 1;
    const auto ms = legalMoves(g); if (depth == 1) return ms.size();
    uint64_t n = 0; for (const Move& m : ms) n += perft(play(g, m), depth - 1); return n;
}

}
