#!/usr/bin/env bash
# Publish the site at https://theband.pancarneiro.com
#
# It lives in a private S3 bucket, served through CloudFront. .deploy.env names them:
#   BUCKET=your-private-bucket
#   REGION=eu-central-1
#   DIST_ID=your-distribution-id
#
# Usage: ./deploy.sh   (needs the AWS CLI signed in)
set -euo pipefail
cd "$(dirname "$0")"
if [[ -f .deploy.env ]]; then source ./.deploy.env; fi
: "${BUCKET:?Set BUCKET in .deploy.env}" "${DIST_ID:?Set DIST_ID in .deploy.env}"
export AWS_DEFAULT_REGION="${REGION:-eu-central-1}" AWS_PAGER=""
node --test >/dev/null || { echo 'The tests fail, so nothing was published. Run npm test to see why.' >&2; exit 1; }
dest="s3://$BUCKET"
# The browser asks for the newest code on every visit, so the files always belong together.
fresh='no-cache,max-age=0,must-revalidate'
for dir in src songs; do
  aws s3 cp "$dir" "$dest/$dir" --recursive --exclude '*' --include '*.js' --content-type 'text/javascript; charset=utf-8' --cache-control "$fresh" --only-show-errors
done
aws s3 cp style.css "$dest/style.css" --content-type 'text/css; charset=utf-8' --cache-control "$fresh" --only-show-errors
aws s3 cp icon.svg "$dest/icon.svg" --content-type image/svg+xml --cache-control 'public,max-age=604800' --only-show-errors
aws s3 cp icon-180.png "$dest/icon-180.png" --content-type image/png --cache-control 'public,max-age=604800' --only-show-errors
aws s3 cp share.jpg "$dest/share.jpg" --content-type image/jpeg --cache-control 'public,max-age=86400' --only-show-errors
aws s3 cp share "$dest/share" --recursive --exclude '*' --include '*.jpg' --content-type image/jpeg --cache-control 'public,max-age=86400' --only-show-errors
# The page goes last, once everything it asks for is there.
aws s3 cp index.html "$dest/index.html" --content-type 'text/html; charset=utf-8' --cache-control "$fresh" --only-show-errors
# Each song's own address, such as /paper-boats
pages=$(mktemp -d)
node pages.js "$pages"
aws s3 cp "$pages" "$dest" --recursive --content-type 'text/html; charset=utf-8' --cache-control "$fresh" --only-show-errors
rm -r "$pages"
aws cloudfront create-invalidation --distribution-id "$DIST_ID" --paths '/*' --query 'Invalidation.Id' --output text
echo 'Published. CloudFront needs a minute or so to show it everywhere.'
