const normalizeN = (n) => {
   if (!Number.isFinite(n) || !Number.isInteger(n)) {
       throw new TypeError('n must be a finite integer');
   }

   if (n < 0) {
       throw new RangeError('n must be greater than or equal to 0');
   }

   return n;
};

const assertSafeInteger = (value) => {
   if (!Number.isSafeInteger(value)) {
       throw new RangeError('result exceeds Number.MAX_SAFE_INTEGER');
   }

   return value;
};

var sum_to_n_a = function(n) {
   const m = normalizeN(n);
   return assertSafeInteger((m * (m + 1)) / 2);
};

var sum_to_n_b = function(n) {
   const m = normalizeN(n);
   let sum = 0;

   for (let i = 1; i <= m; i++) {
       sum += i;
   }

   return assertSafeInteger(sum);
};

var sum_to_n_c = function(n) {
   const m = normalizeN(n);

   // Recurrence with logarithmic depth:
   // S(2k) = 2*S(k) + k^2
   // S(2k + 1) = 2*S(k) + k^2 + 2k + 1
   const fastSum = (k) => {
       if (k === 0) return 0;

       const half = Math.floor(k / 2);
       const partial = fastSum(half);
       const base = (2 * partial) + (half * half);

       return (k % 2 === 0) ? base : base + (2 * half) + 1;
   };

   return assertSafeInteger(fastSum(m));
};
