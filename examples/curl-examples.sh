#!/bin/bash

# Quotes Service REST API Examples
# Make sure the server is running: npm run dev

BASE_URL="http://localhost:3000"

echo "🚀 Quotes Service REST API Examples"
echo "=================================="
echo

# Health check
echo "📋 Health Check"
echo "curl $BASE_URL/health"
curl -s "$BASE_URL/health" | jq .
echo
echo

# Get random quote
echo "🎲 Get Random Quote"
echo "curl $BASE_URL/api/quotes/random"
QUOTE_RESPONSE=$(curl -s "$BASE_URL/api/quotes/random")
echo "$QUOTE_RESPONSE" | jq .
QUOTE_ID=$(echo "$QUOTE_RESPONSE" | jq -r .id)
echo
echo

# Like the quote we just got
if [ "$QUOTE_ID" != "null" ] && [ "$QUOTE_ID" != "" ]; then
    echo "❤️  Like Quote: $QUOTE_ID"
    echo "curl -X POST $BASE_URL/api/quotes/$QUOTE_ID/like"
    curl -s -X POST "$BASE_URL/api/quotes/$QUOTE_ID/like" | jq .
    echo
    echo

    # Get similar quotes
    echo "🔍 Get Similar Quotes (limit=2)"
    echo "curl \"$BASE_URL/api/quotes/$QUOTE_ID/similar?limit=2\""
    curl -s "$BASE_URL/api/quotes/$QUOTE_ID/similar?limit=2" | jq .
    echo
    echo

    # Like the same quote again (should be idempotent)
    echo "❤️  Like Same Quote Again (Idempotent)"
    echo "curl -X POST $BASE_URL/api/quotes/$QUOTE_ID/like"
    curl -s -X POST "$BASE_URL/api/quotes/$QUOTE_ID/like" | jq .
    echo
    echo
else
    echo "⚠️  No quote ID received, skipping like and similar examples"
fi

# Error examples
echo "🚫 Error Examples"
echo

echo "404 - Quote not found:"
echo "curl -X POST $BASE_URL/api/quotes/non-existent/like"
curl -s -X POST "$BASE_URL/api/quotes/non-existent/like" | jq .
echo
echo

echo "400 - Invalid quote ID:"
echo "curl -X POST $BASE_URL/api/quotes/invalid@id!/like"
curl -s -X POST "$BASE_URL/api/quotes/invalid@id!/like" | jq .
echo
echo

echo "400 - Invalid limit parameter:"
echo "curl \"$BASE_URL/api/quotes/any-id/similar?limit=20\""
curl -s "$BASE_URL/api/quotes/any-id/similar?limit=20" | jq .
echo
echo

# Rate limiting example (uncomment to test)
# echo "429 - Rate limiting (after 60+ requests):"
# for i in {1..65}; do
#     curl -s "$BASE_URL/api/quotes/random" > /dev/null
# done
# curl -s "$BASE_URL/api/quotes/random" | jq .

echo "✅ REST API examples completed!"
echo
echo "💡 Try these URLs in your browser:"
echo "   - API Documentation: $BASE_URL/docs"
echo "   - Health Check: $BASE_URL/health"
echo "   - Random Quote: $BASE_URL/api/quotes/random"
echo
