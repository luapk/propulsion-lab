p=$1; shift; for j in "$@"; do p=$((p+1)); echo "$(date +%T) $j"; bash /tmp/hs/job.sh $j $p; done; echo "$(date +%T) END"
