#!/bin/sh
# All biomes in parallel: tools/balance.sh [runs]
cd "$(dirname "$0")/.."
for b in forest city desert beach mountain; do node tools/bots.mjs "${1:-20}" $b > /tmp/clade-$b.txt & done; wait
for b in forest city desert beach mountain; do cat /tmp/clade-$b.txt; rm /tmp/clade-$b.txt; done
