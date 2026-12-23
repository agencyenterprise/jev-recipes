.PHONY: help setup generate docs test ci pack-check build site clean new format validate-evals-offline patch minor major FORCE
.DEFAULT_GOAL := help
export RECIPE KIND

help:
	@echo "make setup                  Install locked development dependencies"
	@echo "make generate               Refresh exports and catalog data"
	@echo "make docs                   Refresh generated code and documentation without formatting"
	@echo "make test                   Run offline recipe and tooling tests"
	@echo "make test RECIPE=route      Run one recipe's tests"
	@echo "make ci                     Run all checks, including the npm archive"
	@echo "make pack-check             Build, inspect, and test the npm archive"
	@echo "make new RECIPE=my-recipe   Scaffold a recipe and its test file (KIND=choice|score|gate|comparison|labels|selection)"
	@echo "make validate-evals-offline Check all single-recipe datasets without model calls"
	@echo "make evals-benchmark-MODEL  Benchmark one approved model such as jev-1.13.0 and save a dated snapshot"
	@echo "                            Review updated recipe guides and regression baselines after the run."
	@echo "                            Run make build first. Live calls require TYPESAFE_API_KEY and spend quota."
	@echo "make build / make clean     Build or remove compiled output"
	@echo "make site                   Build the site and start a local preview (default port 4173)"
	@echo "make format                 Format the codebase"
	@echo "make patch / minor / major  Bump the version and push main with tags"

setup:
	@npm ci --ignore-scripts
	@npm ci --ignore-scripts --prefix examples/support-routing

generate:
	@npm run generate

docs:
	@npm run docs

test:
	@node scripts/test.mjs

ci:
	@npm run ci

pack-check:
	@npm run pack:check

build:
	@npm run build

site:
	@npm run site:build
	@npm run site:preview -- --local

clean:
	@npm run clean

new:
	@node scripts/new-recipe.mjs

validate-evals-offline:
	@npm run eval:validate

evals-benchmark-%: FORCE
	@node --env-file-if-exists=.env evals/benchmark.mjs "$*"

FORCE:

format:
	@npm run format

patch:
	@npm version patch
	@git push origin main --tags

minor:
	@npm version minor
	@git push origin main --tags

major:
	@npm version major
	@git push origin main --tags
