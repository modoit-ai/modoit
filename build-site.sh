#!/bin/sh
set -eu

# Copy only public resources. Keep administration and server files out of the site.
mkdir -p site-output
cp -R index.html prompt.html resource.html reviews.html review-feed.html \
  *.css class.js prompt.js resource.js script.js site.js review-nav.js \
  inquiry.js archive-snapshot.js records.js robots.txt sitemap.xml \
  google*.html naver*.html images assets fonts modoit-2027.pdf site-output/
