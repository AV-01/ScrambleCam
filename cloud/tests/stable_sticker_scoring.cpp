#include "CubeDecoder.hpp"

#include <iostream>
#include <random>

int main() {
  using namespace cube;
  const std::string scramble = "R U2 F' D L2 B U' R2 F2 D2 B' U";
  std::vector<Move> scrambleMoves;
  if (!parseAlg(scramble, scrambleMoves)) return 1;

  auto state = applyMovesFacelets(solvedFaceletsArray(), scrambleMoves);
  const auto solution = invertAlg(scrambleMoves);
  std::vector<FrameObservation> frames;
  std::mt19937 rng(9);
  auto appendFrame = [&](bool noisy, bool blank) {
    // Noisy reads can resemble a legal turn even though the cube did not move.
    const Move falseTurn{static_cast<MoveFamily>(rng() % 6), 1};
    const auto phantom = applyMoveFacelets(state, falseTurn);
    FrameObservation frame{};
    frame.frame = frames.size();
    frame.tMs = frame.frame * 50;
    frame.cubeFound = !blank;
    if (!blank) {
      for (int side : {0, 1, 2}) {
        auto& face = frame.sides[side];
        face.present = true;
        face.view = side == 1 ? 0.46 : 0.9;
        for (int i = 0; i < 9; ++i) {
          auto& sticker = face.stickers[i];
          const int facelet = side * 9 + i;
          sticker.color = state[facelet];
          sticker.confidence = 0.95f;
          if (noisy && i != 4 && phantom[facelet] != sticker.color) {
            sticker.color = phantom[facelet];
            sticker.confidence = 0.52f + (rng() % 14) / 100.0f;
          }
        }
      }
    }
    frames.push_back(frame);
  };

  for (int i = 0; i < 5; ++i) appendFrame(false, false);
  for (const auto& move : solution) {
    appendFrame(false, true);
    appendFrame(true, false);
    appendFrame(true, false);
    state = applyMoveFacelets(state, move);
    appendFrame(false, false);
    appendFrame(true, false);
    appendFrame(true, false);
  }
  for (int i = 0; i < 9; ++i) appendFrame(false, false);

  RealVideoOptions options;
  options.hasEm = true;
  options.em = 0;
  options.lastLayer = false;
  options.beam = 80;
  options.stableStickerScoring = true;
  const auto result = decodeFastVideo(frames, scramble, options);
  std::vector<Move> decoded;
  for (const auto& move : result.moves) decoded.push_back(move.move);
  if (!result.solved || formatAlg(decoded) != formatAlg(solution)) {
    std::cerr << "Expected " << formatAlg(solution) << ", got " << formatAlg(decoded) << '\n';
    return 1;
  }
  return 0;
}
