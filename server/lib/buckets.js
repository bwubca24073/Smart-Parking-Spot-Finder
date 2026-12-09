// Time is divided into 30-minute buckets. A booking "locks" one slot in every
// bucket it covers. A unique index on (parking, slot, bucket) makes double
// booking impossible even under concurrent requests -- and it works on a plain
// standalone MongoDB (no replica-set/transactions needed).
const BUCKET_MIN = 30;
const BUCKET_MS = BUCKET_MIN * 60 * 1000;

const bucketOf = (ms) => Math.floor(ms / BUCKET_MS);
const bucketStartMs = (b) => b * BUCKET_MS;
const isAligned = (ms) => ms % BUCKET_MS === 0;
const roundDownToBucket = (ms) => bucketOf(ms) * BUCKET_MS;
const roundUpToBucket = (ms) => Math.ceil(ms / BUCKET_MS) * BUCKET_MS;

/** bucket numbers covered by [startMs, endMs) */
function bucketsForRange(startMs, endMs) {
  const out = [];
  for (let b = bucketOf(startMs); b < Math.ceil(endMs / BUCKET_MS); b++) out.push(b);
  return out;
}

module.exports = {
  BUCKET_MIN, BUCKET_MS, bucketOf, bucketStartMs, isAligned,
  roundDownToBucket, roundUpToBucket, bucketsForRange,
};
