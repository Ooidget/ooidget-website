#include <catch2/catch_test_macros.hpp>
#include "Rules.h"

using namespace chess;

// (perft: the standard positions' move counts - every rule at once: castling, en passant, promotion, checks, pins)
TEST_CASE("rules: perft from the start", "[rules]")
{
    const Position g = startPosition();
    CHECK(fen(g) == "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    CHECK(perft(g, 1) == 20); CHECK(perft(g, 2) == 400); CHECK(perft(g, 3) == 8902); CHECK(perft(g, 4) == 197281);
}
TEST_CASE("rules: perft, Kiwipete and others (chessprogramming.org's positions)", "[rules]")
{
    Position g;
    REQUIRE(fromFen("r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1", g));
    CHECK(perft(g, 1) == 48); CHECK(perft(g, 2) == 2039); CHECK(perft(g, 3) == 97862);
    REQUIRE(fromFen("8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1", g));
    CHECK(perft(g, 1) == 14); CHECK(perft(g, 2) == 191); CHECK(perft(g, 3) == 2812); CHECK(perft(g, 4) == 43238);
    REQUIRE(fromFen("r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1", g));
    CHECK(perft(g, 1) == 6); CHECK(perft(g, 2) == 264); CHECK(perft(g, 3) == 9467);
    REQUIRE(fromFen("rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8", g));
    CHECK(perft(g, 1) == 44); CHECK(perft(g, 2) == 1486); CHECK(perft(g, 3) == 62379);
}
TEST_CASE("rules: a move round trip - FEN, UCI, the clocks", "[rules]")
{
    Position g = startPosition();
    const auto ms = legalMoves(g);
    const auto e4 = std::find_if(ms.begin(), ms.end(), [](const Move& m) { return uci(m) == "e2e4"; });
    REQUIRE(e4 != ms.end()); CHECK(e4->dbl);
    g = play(g, *e4);
    CHECK(fen(g) == "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1");
    Position back; REQUIRE(fromFen(fen(g), back)); CHECK(fen(back) == fen(g));
    CHECK(squareOf("e4") == 28); CHECK(squareName(28) == "e4");
    CHECK(attackers(g, squareOf("d5"), true).size() == 1);
}
