#!/bin/sh
# Replaces the postgis/postgis image's default init script, which installs
# postgis + topology + tiger geocoder into the database. Re-Vanta only needs
# `postgis`, and it is created by the first Prisma migration, so local dev
# matches hosted Postgres (Neon / Supabase) where only migrations create things.
echo "revanta: skipping default PostGIS extensions (Prisma migrations create them)"
