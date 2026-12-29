# . tools/pomoc/s.sh   nastaví cesty pro ostatní pomůcky (S = dočasný adresář sezení, dá se zadat předem)
export R=/home/user/JIRSTAN-LOGISTICS-GAME
export NODE_PATH=/opt/node22/lib/node_modules
export S="${S:-/tmp/jirstan}"
mkdir -p "$S/ok" "$S/shot67"
