# The chess example, in C++: its rules and its game (src/) - one code for the Windows demo and, as WebAssembly, the web page.
cmake_minimum_required(VERSION 3.22)
project(ooidget_chess CXX)
set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
include(FetchContent)
FetchContent_Declare(Catch2 GIT_REPOSITORY https://github.com/catchorg/Catch2.git GIT_TAG v3.5.4 GIT_SHALLOW TRUE)
FetchContent_MakeAvailable(Catch2)

add_library(chess_core STATIC src/Rules.cpp)
target_include_directories(chess_core PUBLIC src)
if(MSVC)
    target_compile_options(chess_core PRIVATE /W4 /utf-8)
endif()

add_executable(chess_tests src/tests/Rules_test.cpp)
target_link_libraries(chess_tests PRIVATE chess_core Catch2::Catch2WithMain)

# The page's rules: the same Rules.cpp as WebAssembly (host/chess.wasm, read by host/rules.js) - zig c++ (wasm32-wasi, a
# reactor: no main; the page answers its few WASI imports). zig: on PATH, or ZIG set.
find_program(ZIG zig HINTS "$ENV{LOCALAPPDATA}/Microsoft/WinGet/Packages/zig.zig_Microsoft.Winget.Source_8wekyb3d8bbwe/zig-x86_64-windows-0.15.2")
if(ZIG)
    add_custom_command(OUTPUT "${CMAKE_CURRENT_SOURCE_DIR}/host/chess.wasm"
        COMMAND "${ZIG}" c++ -target wasm32-wasi -Oz -std=c++20 -fno-exceptions -mexec-model=reactor -I "${CMAKE_CURRENT_SOURCE_DIR}/src"
                "${CMAKE_CURRENT_SOURCE_DIR}/src/Rules.cpp" "${CMAKE_CURRENT_SOURCE_DIR}/src/RulesWasm.cpp" -o "${CMAKE_CURRENT_SOURCE_DIR}/host/chess.wasm"
        DEPENDS src/Rules.cpp src/RulesWasm.cpp src/Rules.h VERBATIM)
    add_custom_target(chess_wasm ALL DEPENDS "${CMAKE_CURRENT_SOURCE_DIR}/host/chess.wasm")
else()
    message(STATUS "zig not found: host/chess.wasm not rebuilt")
endif()
