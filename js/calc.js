/*
 * Estimate of how much less income tax an employee would pay in the 2026
 * annual settlement after reporting rent, health plan, education and domestic
 * staff expenses. Pure functions, no DOM.
 *
 * Assumptions (shown to the user):
 *  - the same gross salary every month of the year, plus the 13th salary;
 *  - nothing of this was reported before.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./tables-2026.js'));
  else root.BorradorCalc = factory(root.BorradorTables2026);
})(typeof self !== 'undefined' ? self : this, function (T) {
  function contributionBase(monthlyGross) {
    var p = T.payroll;
    var growth = Math.pow(p.capDecember2026 / p.capDecember2025, 1 / 12);
    var total = 0;
    for (var month = 1; month <= 12; month++) {
      var cap = p.capDecember2025 * Math.pow(growth, month);
      total += Math.min(monthlyGross, cap);
      // Half a 13th salary is paid in June and in December, each capped at half the cap.
      if (month === 6 || month === 12) total += Math.min(monthlyGross / 2, cap / 2);
    }
    return total;
  }

  function bracketFor(taxable) {
    var found = T.scale[0];
    for (var i = 0; i < T.scale.length; i++) if (taxable > T.scale[i][0]) found = T.scale[i];
    return found;
  }

  function taxOn(taxable) {
    if (taxable <= 0) return 0;
    var b = bracketFor(taxable);
    return b[1] + (taxable - b[0]) * b[2];
  }

  /*
   * input: {
   *   monthlyGross, spouse (bool), children (int),
   *   rentPaid, notHomeowner (bool), healthPaid, educationPaid, domesticPaid   // yearly amounts
   * }
   */
  function estimate(input) {
    var monthlyGross = Math.max(0, Number(input.monthlyGross) || 0);
    var children = Math.max(0, Math.floor(Number(input.children) || 0));
    var paid = {
      rent: Math.max(0, Number(input.rentPaid) || 0),
      health: Math.max(0, Number(input.healthPaid) || 0),
      education: Math.max(0, Number(input.educationPaid) || 0),
      domestic: Math.max(0, Number(input.domesticPaid) || 0)
    };

    var gross = monthlyGross * 13;
    var contributions = contributionBase(monthlyGross) * T.payroll.contributionRate;
    var net = gross - contributions;

    var personal = (T.personal.nonTaxable + T.personal.employeeSpecial +
      (input.spouse ? T.personal.spouse : 0) + children * T.personal.child) * T.personal.thirteenthFactor;

    var taxableBefore = Math.max(0, net - personal);
    var taxBefore = taxOn(taxableBefore);

    var rentAllowed = input.notHomeowner ? Math.min(paid.rent * T.caps.rentRate, T.caps.rent) : 0;
    var educationAllowed = Math.min(paid.education, T.caps.education);
    var domesticAllowed = Math.min(paid.domestic, T.caps.domestic);
    var healthCap = T.caps.healthRate * Math.max(0, net - rentAllowed - educationAllowed - domesticAllowed);
    var healthAllowed = Math.min(paid.health, healthCap);

    var allowedTotal = rentAllowed + educationAllowed + domesticAllowed + healthAllowed;
    var taxableAfter = Math.max(0, net - personal - allowedTotal);
    var taxAfter = taxOn(taxableAfter);

    return {
      gross: gross,
      contributions: contributions,
      net: net,
      personal: personal,
      taxableBefore: taxableBefore,
      taxBefore: taxBefore,
      rateBefore: taxableBefore > 0 ? bracketFor(taxableBefore)[2] : 0,
      paid: paid,
      allowed: { rent: rentAllowed, health: healthAllowed, education: educationAllowed, domestic: domesticAllowed },
      healthCap: healthCap,
      allowedTotal: allowedTotal,
      taxableAfter: taxableAfter,
      taxAfter: taxAfter,
      saving: taxBefore - taxAfter,
      rentSkipped: paid.rent > 0 && !input.notHomeowner
    };
  }

  return { estimate: estimate, taxOn: taxOn, contributionBase: contributionBase };
});
