// Dimensionless single point-mass thin lens, all angles in units of θ_E.
// x increases to the right, y increases upwards.
(function (root) {
  'use strict';
  function solveLens(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new TypeError('Source coordinates must be finite numbers.');
    }
    const beta = Math.hypot(x, y);
    if (beta === 0) return {kind: 'ring', beta: 0, radius: 1};
    if (!Number.isFinite(beta)) throw new RangeError('Source offset overflow.');
    const nx = x / beta, ny = y / beta;
    const plus = beta / 2 + Math.hypot(beta / 2, 1);
    // Product of roots is -1. Avoid cancellation in the faint image.
    const minus = -1 / plus;
    function image(theta) {
      return {
        theta, x: theta * nx, y: theta * ny,
        residual: theta - 1 / theta - beta
      };
    }
    return {kind: 'pair', beta, images: [image(plus), image(minus)]};
  }
  if (typeof module === 'object' && module.exports) module.exports = {solveLens};
  else root.solveLens = solveLens;
})(globalThis);
