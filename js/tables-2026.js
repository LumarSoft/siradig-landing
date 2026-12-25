/*
 * Official ARCA figures for the 2026 annual settlement of the income tax
 * withheld from employees (fourth category). Checked on 2026-12-24.
 *
 * Sources:
 *  - Personal deductions (art. 30), annual 2026:
 *    https://www.arca.gob.ar/gananciasYBienes/ganancias/personas-humanas-sucesiones-indivisas/deducciones/documentos/Deducciones-personales-art-30-liq-anual-2026.pdf
 *  - Tax scale (art. 94), annual 2026:
 *    https://www.afip.gob.ar/gananciasYBienes/ganancias/personas-humanas-sucesiones-indivisas/declaracion-jurada/documentos/Tabla-Art-94-LIG-liquidacion-anual-y-final-2026.pdf
 *  - General deductions and caps:
 *    https://www.arca.gob.ar/gananciasYBienes/ganancias/personas-humanas-sucesiones-indivisas/deducciones/deducciones-generales.asp
 *
 * NOT YET VALIDATED BY AN ACCOUNTANT. Open points are listed in README.md.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BorradorTables2026 = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  return {
    period: 2026,
    checkedOn: '2026-12-24',

    personal: {
      nonTaxable: 6019671.36,      // ganancia no imponible
      employeeSpecial: 28894422.56, // deducción especial, apartado 2
      spouse: 5669323.06,
      child: 2859060.31,
      thirteenthFactor: 13 / 12     // "doceava parte adicional"
    },

    // [lower bound, fixed amount, rate over the excess]
    scale: [
      [0, 0, 0.05],
      [2336953.69, 116847.68, 0.09],
      [4673907.36, 327173.52, 0.12],
      [7010861.05, 607607.96, 0.15],
      [10516291.59, 1133422.54, 0.19],
      [21032583.18, 3131517.94, 0.23],
      [31548874.77, 5550265.01, 0.27],
      [47323312.16, 9809363.10, 0.31],
      [70984968.25, 17144476.49, 0.35]
    ],

    payroll: {
      contributionRate: 0.17, // jubilación 11% + PAMI 3% + obra social 3%
      // Monthly cap on the contribution base. Only the two December values are
      // known; the months in between are interpolated geometrically.
      capDecember2025: 3731212.01,
      capDecember2026: 4967183.95
    },

    caps: {
      rentRate: 0.4,
      rent: 6019671.36,       // equal to the non-taxable amount
      domestic: 6019671.36,   // equal to the non-taxable amount
      education: 2407868.54,  // 40% of the non-taxable amount, treated as a global cap
      healthRate: 0.05        // of net income after contributions and other general deductions
    }
  };
});
