# hlidka.sh sada1 sada2 …   pustí sady testů po dvou a vypíše jen chyby a součty, celý výpis je v $S/h_<sada>.txt
cd "$R"
printf '%s\n' "$@" | xargs -P 2 -I{} sh -c 'timeout 280 node tools/testy/{}.cjs < /dev/null > "$S/h_{}.txt" 2>&1; echo "{}: $(tail -1 "$S/h_{}.txt" | cut -c1-120)"; grep CHYBA "$S/h_{}.txt" | cut -c1-500'
true
