#!/usr/bin/env bash
# End-to-end check against a running dev server. Creates two items, exercises the
# watch log and the status transitions from data-shape.md 5, then deletes both.
#
#   pnpm dev            # in another terminal
#   ./scripts/smoke.sh  # or: PORT=8799 ./scripts/smoke.sh
set -euo pipefail

API="http://localhost:${PORT:-8787}/api"
fail=0

check() { # check <label> <expected> <actual>
  if [ "$2" = "$3" ]; then
    echo "  ok   $1"
  else
    echo "  FAIL $1: expected '$2', got '$3'"
    fail=1
  fi
}

json() { python3 -c "import json,sys; d=json.load(sys.stdin); print($1)"; }

echo "health"
check "db reachable" "ok" "$(curl -s "${API%/api}/health" | json 'd["status"]')"

echo "search"
hits=$(curl -s "$API/tmdb/search?q=fight+club")
check "top hit is Fight Club" "movie:550" "$(echo "$hits" | json 'd[0]["tmdbKey"]')"
check "year parsed" "1999" "$(echo "$hits" | json 'd[0]["year"]')"
check "type mapped for add" "film" "$(echo "$hits" | json 'd[0]["type"]')"
check "trimmed to 6 fields" "6" "$(echo "$hits" | json 'len(d[0])')"
check "people filtered out" "0" \
  "$(echo "$hits" | json 'len([r for r in d if not r["tmdbKey"].startswith(("movie:","tv:"))])')"
check "empty q rejected" "q required" \
  "$(curl -s "$API/tmdb/search?q=" | json 'd["error"]')"

echo "film"
film=$(curl -s -X POST "$API/items" -H 'content-type: application/json' \
  -d '{"tmdbKey":"movie:550","status":"watchlist"}')
film_id=$(echo "$film" | json 'd["id"]')
check "title from tmdb" "Fight Club" "$(echo "$film" | json 'd["title"]')"
check "year from release_date" "1999" "$(echo "$film" | json 'd["year"]')"
check "type mapped movie->film" "film" "$(echo "$film" | json 'd["type"]')"

dupe=$(curl -s -X POST "$API/items" -H 'content-type: application/json' \
  -d '{"tmdbKey":"movie:550"}' | json 'd["id"]')
check "duplicate add upserts" "$film_id" "$dupe"

meta=$(curl -s "$API/meta" | json '[m for m in d if m["tmdbKey"]=="movie:550"][0]')
check "director from credits.crew" "David Fincher" \
  "$(curl -s "$API/meta" | json '[m for m in d if m["tmdbKey"]=="movie:550"][0]["director"]')"
check "imdb id top-level" "tt0137523" \
  "$(curl -s "$API/meta" | json '[m for m in d if m["tmdbKey"]=="movie:550"][0]["imdbId"]')"

curl -s -X POST "$API/watch" -H 'content-type: application/json' \
  -d "{\"itemId\":$film_id}" > /dev/null
check "film watched on first log" "watched" \
  "$(curl -s "$API/items" | json "[i for i in d if i['id']==$film_id][0]['status']")"

echo "show"
show=$(curl -s -X POST "$API/items" -H 'content-type: application/json' \
  -d '{"tmdbKey":"tv:1399","status":"watchlist"}')
show_id=$(echo "$show" | json 'd["id"]')
check "title from name" "Game of Thrones" "$(echo "$show" | json 'd["title"]')"
check "type mapped tv->show" "show" "$(echo "$show" | json 'd["type"]')"

marked=$(curl -s -X POST "$API/watch/season" -H 'content-type: application/json' \
  -d "{\"itemId\":$show_id,\"season\":1}" | json 'd["marked"]')
check "season 1 has 10 episodes" "10" "$marked"
check "watchlist -> watching" "watching" \
  "$(curl -s "$API/items" | json "[i for i in d if i['id']==$show_id][0]['status']")"

for s in 2 3 4 5 6 7 8; do
  curl -s -X POST "$API/watch/season" -H 'content-type: application/json' \
    -d "{\"itemId\":$show_id,\"season\":$s}" > /dev/null
done
check "all seasons -> watched (specials ignored)" "watched" \
  "$(curl -s "$API/items" | json "[i for i in d if i['id']==$show_id][0]['status']")"

curl -s -X DELETE "$API/watch?itemId=$show_id&season=8&episode=6" > /dev/null
check "unmark one episode -> watching" "watching" \
  "$(curl -s "$API/items" | json "[i for i in d if i['id']==$show_id][0]['status']")"

echo "cleanup"
curl -s -X DELETE "$API/items/$film_id" > /dev/null
curl -s -X DELETE "$API/items/$show_id" > /dev/null
check "watch rows cascade with item" "0" \
  "$(curl -s "$API/watch" | json "len([w for w in d if w['itemId'] in ($film_id,$show_id)])")"

exit $fail
