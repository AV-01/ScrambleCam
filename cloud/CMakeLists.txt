cmake_minimum_required(VERSION 3.16)
project(cptimer_cloud LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

set(CORE_DIR "${CMAKE_CURRENT_SOURCE_DIR}/../packages/cube-core")
set(CFOP_DIR "${CMAKE_CURRENT_SOURCE_DIR}/../packages/cfop")

add_library(cptimer_cfop STATIC
  "${CFOP_DIR}/src/Analysis.cpp"
  "${CORE_DIR}/CubeEngine.cpp"
)
target_include_directories(cptimer_cfop PUBLIC "${CFOP_DIR}/src" "${CORE_DIR}")

add_library(cptimer_cloud_decoder STATIC
  "${CORE_DIR}/CubeVisionFit.cpp"
  "${CORE_DIR}/CubeDecoder.cpp"
)
target_link_libraries(cptimer_cloud_decoder PUBLIC cptimer_cfop)

add_executable(cptimer_cloud
  cloud_cli.cpp
  "${CORE_DIR}/CubeCoach.cpp"
)
target_link_libraries(cptimer_cloud PRIVATE cptimer_cloud_decoder)

add_executable(cfop "${CFOP_DIR}/src/main.cpp")
target_link_libraries(cfop PRIVATE cptimer_cfop)

include(CTest)
if(BUILD_TESTING)
  add_executable(cloud_decoder_test tests/stable_sticker_scoring.cpp)
  target_link_libraries(cloud_decoder_test PRIVATE cptimer_cloud_decoder)
  add_test(NAME stable_sticker_scoring COMMAND cloud_decoder_test)
endif()
