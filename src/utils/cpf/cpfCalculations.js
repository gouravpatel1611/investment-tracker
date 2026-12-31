
import {
  getQuarterForMonth,
} from "./cpfHelpers";

/**
 * ==================================================
 * FINANCIAL YEAR MONTHS
 * ==================================================
 */
export function getFinancialYearMonths(
  financialYear
) {
  const [startYear] = String(
    financialYear
  )
    .split("-")
    .map(Number);

  return Array.from(
    { length: 12 },
    (_, index) => {
      const monthOffset =
        index + 3;

      const date = new Date(
        startYear,
        monthOffset,
        1
      );

      const year =
        date.getFullYear();

      const month = String(
        date.getMonth() + 1
      ).padStart(2, "0");

      return {
        index,
        date: `${year}-${month}-01`,
        month: date.getMonth(),
        year,
        quarter:
          getQuarterForMonth(
            date.getMonth()
          ),
      };
    }
  );
}

/**
 * ==================================================
 * CURRENT MONTH INDEX
 * ==================================================
 */
export function getCurrentFinancialYearMonthIndex(
  financialYear
) {
  const months =
    getFinancialYearMonths(
      financialYear
    );

  const today = new Date();

  const currentYear =
    today.getFullYear();

  const currentMonth =
    today.getMonth();

  const currentDateValue =
    currentYear * 12 +
    currentMonth;

  const firstMonth = months[0];

  const firstMonthValue =
    firstMonth.year * 12 +
    firstMonth.month;

  const lastMonth = months[11];

  const lastMonthValue =
    lastMonth.year * 12 +
    lastMonth.month;

  if (
    currentDateValue <
    firstMonthValue
  ) {
    return -1;
  }

  if (
    currentDateValue >
    lastMonthValue
  ) {
    return 11;
  }

  return (
    currentDateValue -
    firstMonthValue
  );
}

/**
 * ==================================================
 * AVERAGE INTEREST RATE
 * ==================================================
 */
export function calculateAverageInterestRate(
  interestRates = {}
) {
  const rates = [
    Number(interestRates.Q1) || 0,
    Number(interestRates.Q2) || 0,
    Number(interestRates.Q3) || 0,
    Number(interestRates.Q4) || 0,
  ];

  return (
    rates.reduce(
      (sum, rate) => sum + rate,
      0
    ) / 4
  );
}

/**
 * ==================================================
 * OPENING BALANCE INTEREST
 * ==================================================
 */
export function calculateOpeningBalanceInterest({
  openingBalance = 0,
  interestRates = {},
}) {
  const balance =
    Number(openingBalance) || 0;

  const quarterInterest = {};

  let total = 0;

  [
    "Q1",
    "Q2",
    "Q3",
    "Q4",
  ].forEach((quarter) => {
    const rate =
      Number(
        interestRates[quarter]
      ) || 0;

    const interest =
      (balance * rate * 3) / 1200;

    quarterInterest[quarter] =
      interest;

    total += interest;
  });

  return {
    quarterInterest,
    total,
  };
}

/**
 * ==================================================
 * OPENING BALANCE CURRENT INTEREST
 * ==================================================
 */
export function calculateCurrentOpeningBalanceInterest({
  openingBalance = 0,
  interestRates = {},
  financialYear,
}) {
  const balance =
    Number(openingBalance) || 0;

  const months =
    getFinancialYearMonths(
      financialYear
    );

  const currentIndex =
    getCurrentFinancialYearMonthIndex(
      financialYear
    ) - 1;

  if (currentIndex < 0) {
    return {
      total: 0,
      monthlyDetails: [],
    };
  }

  let total = 0;

  const monthlyDetails =
    months
      .slice(0, currentIndex + 1)
      .map((month) => {
        const rate =
          Number(
            interestRates[
              month.quarter
            ]
          ) || 0;

        const interest =
          (balance * rate) / 1200;

        total += interest;

        return {
          date: month.date,
          quarter: month.quarter,
          rate,
          interest,
        };
      });

  return {
    total,
    monthlyDetails,
  };
}

/**
 * ==================================================
 * OWN CPF - DEPOSIT INTEREST
 * ==================================================
 *
 * Current month tak deposit interest.
 *
 * April deposit:
 * April se current month tak.
 *
 * May deposit:
 * May se current month tak.
 *
 * Current month bhi include hoga.
 */

export function calculateDepositInterest({
  monthlyDeposit = 0,
  interestRates = {},
  financialYear,
  fullYear = false,
}) {
  const deposit =
    Number(monthlyDeposit) || 0;

  const months =
    getFinancialYearMonths(
      financialYear
    );

  const currentIndex = fullYear
    ? 11
    : getCurrentFinancialYearMonthIndex(
        financialYear
      );

  if (currentIndex < 0) {
    return {
      monthlyDetails: [],
      totalInterest: 0,
    };
  }

  let totalInterest = 0;

  const monthlyDetails =
    months
      .slice(0, currentIndex + 1)
      .map(
        (
          depositMonth,
          depositIndex
        ) => {
          let depositInterest = 0;

          for (
            let interestIndex =
              depositIndex;
            interestIndex <= currentIndex;
            interestIndex++
          ) {
            const interestMonth =
              months[interestIndex];

            const rate =
              Number(
                interestRates[
                  interestMonth.quarter
                ]
              ) || 0;

            const interest =
              (deposit * rate) / 1200;

            depositInterest +=
              interest;
          }

          totalInterest +=
            depositInterest;

          return {
            date: depositMonth.date,

            quarter:
              depositMonth.quarter,

            rate:
              Number(
                interestRates[
                  depositMonth.quarter
                ]
              ) || 0,

            deposit,

            months:
              currentIndex -
              depositIndex +
              1,

            interest:
              depositInterest,
          };
        }
      );

  return {
    monthlyDetails,
    totalInterest,
  };
}


/**
 * ==================================================
 * OWN CPF CALCULATION
 * ==================================================
 */

export function calculateCPF({
  openingBalance = 0,
  monthlyDeposit = 0,
  interestRates = {},
  financialYear,
}) {
  const opening =
    Number(openingBalance) || 0;

  const deposit =
    Number(monthlyDeposit) || 0;

  /**
   * Full FY opening interest
   */
  const openingInterest =
    calculateOpeningBalanceInterest({
      openingBalance: opening,
      interestRates,
    });

  /**
   * Current month tak opening interest
   */
  const currentOpeningInterest =
    calculateCurrentOpeningBalanceInterest({
      openingBalance: opening,
      interestRates,
      financialYear,
    });

  /**
   * Current month tak deposit interest
   * Existing display calculation unchanged.
   */
  const depositInterest =
    calculateDepositInterest({
      monthlyDeposit: deposit,
      interestRates,
      financialYear,
    });

  /**
   * Full FY deposit interest
   * Only for Total Interest calculation.
   */
  const fullYearDepositInterest =
    calculateDepositInterest({
      monthlyDeposit: deposit,
      interestRates,
      financialYear,
      fullYear: true,
    });

  /**
   * Full FY deposit
   */
  const totalDeposit =
    deposit * 12;

  /**
   * Current FY months
   */
  const currentIndex =
    getCurrentFinancialYearMonthIndex(
      financialYear
    );

  const currentMonthCount =
    currentIndex >= 0
      ? currentIndex + 1
      : 0;

  /**
   * Current deposits
   */
  const currentDeposit =
    deposit * currentMonthCount;

  /**
   * FULL FY TOTAL INTEREST
   */
  const totalInterest =
    openingInterest.total +
    fullYearDepositInterest.totalInterest;

  /**
   * Full FY closing balance
   */
  const closingBalance =
    opening +
    totalDeposit +
    totalInterest;

  /**
   * CURRENT VALUE
   */
  const currentInvested =
    opening +
    currentDeposit;

  const currentProfit =
    currentOpeningInterest.total +
    depositInterest.totalInterest;

  const currentValue =
    currentInvested +
    currentProfit;

  return {
    openingBalance: opening,

    monthlyDeposit: deposit,

    totalDeposit,

    /**
     * Existing current opening interest display
     */
    interestOnOpeningBalance:
      currentOpeningInterest.total,

    openingQuarterInterest:
      openingInterest.quarterInterest,

    /**
     * Existing current deposit interest display
     */
    interestOnDeposits:
      depositInterest.totalInterest,

    monthlyDetails:
      depositInterest.monthlyDetails,

    /**
     * Full FY total interest
     */
    totalInterest,

    closingBalance,

    /**
     * CURRENT VALUE FIELDS
     */
    currentMonthCount,

    currentDeposit,

    currentInvested,

    currentOpeningInterest:
      currentOpeningInterest.total,

    currentDepositInterest:
      depositInterest.totalInterest,

    currentProfit,

    currentValue,
  };
}


/**
 * ==================================================
 * NVS CPF CALCULATION
 * ==================================================
 *
 * NVS contribution par interest nahi.
 */
export function calculateNVSCPF({
  openingBalance = 0,
  basicPay = 0,
  interestRates = {},
  financialYear,
}) {
  const opening =
    Number(openingBalance) || 0;

  const pay =
    Number(basicPay) || 0;

  /**
   * Monthly NVS contribution
   */
  const monthlyContribution =
    pay * 0.10;

  /**
   * Full FY contribution
   */
  const totalDeposit =
    monthlyContribution * 12;

  /**
   * Full FY opening interest
   */
  const openingInterest =
    calculateOpeningBalanceInterest({
      openingBalance: opening,
      interestRates,
    });

  /**
   * Current month tak opening interest
   */
  const currentOpeningInterest =
    calculateCurrentOpeningBalanceInterest({
      openingBalance: opening,
      interestRates,
      financialYear,
    });

  /**
   * NVS deposit interest ZERO
   */
  const interestOnDeposits = 0;

  /**
   * Full FY total interest
   */
  const totalInterest =
    openingInterest.total;

  /**
   * Full FY closing balance
   */
  const closingBalance =
    opening +
    totalDeposit +
    totalInterest;

  /**
   * Current FY month count
   */
  const currentIndex =
    getCurrentFinancialYearMonthIndex(
      financialYear
    );

  const currentMonthCount =
    currentIndex >= 0
      ? currentIndex + 1
      : 0;

  /**
   * Current NVS contribution
   */
  const currentDeposit =
    monthlyContribution *
    currentMonthCount;

  /**
   * CURRENT VALUE
   */
  const currentInvested =
    opening +
    currentDeposit;

  const currentProfit =
    currentOpeningInterest.total;

  const currentValue =
    currentInvested +
    currentProfit;

  /**
   * Monthly details
   */
  const months =
    getFinancialYearMonths(
      financialYear
    );

  const monthlyDetails =
    currentIndex >= 0
      ? months
          .slice(0, currentIndex + 1)
          .map((month) => ({
            date: month.date,

            quarter:
              month.quarter,

            rate:
              Number(
                interestRates[
                  month.quarter
                ]
              ) || 0,

            deposit:
              monthlyContribution,

            months: 0,

            interest: 0,
          }))
      : [];

  return {
    openingBalance: opening,

    basicPay: pay,

    monthlyDeposit:
      monthlyContribution,

    contribution:
      monthlyContribution,

    totalDeposit,

    interestOnOpeningBalance:
      currentOpeningInterest.total,

    openingQuarterInterest:
      openingInterest.quarterInterest,

    interestOnDeposits,

    monthlyDetails,

    totalInterest,

    closingBalance,

    /**
     * CURRENT VALUE FIELDS
     */
    currentMonthCount,

    currentDeposit,

    currentInvested,

    currentOpeningInterest:
      currentOpeningInterest.total,

    currentDepositInterest: 0,

    currentProfit,

    currentValue,
  };
}

/**
 * ==================================================
 * CPF SUMMARY
 * ==================================================
 */
export function calculateCPFSummary({
  ownCPF = {},
  nvsCPF = {},
}) {
  const ownClosing =
    Number(
      ownCPF.closingBalance
    ) || 0;

  const nvsClosing =
    Number(
      nvsCPF.closingBalance
    ) || 0;

  const ownCurrentValue =
    Number(
      ownCPF.currentValue
    ) || 0;

  const nvsCurrentValue =
    Number(
      nvsCPF.currentValue
    ) || 0;

  const ownProfit =
    Number(
      ownCPF.currentProfit
    ) || 0;

  const nvsProfit =
    Number(
      nvsCPF.currentProfit
    ) || 0;

  return {
    ownClosingBalance:
      ownClosing,

    nvsClosingBalance:
      nvsClosing,

    totalClosingBalance:
      ownClosing +
      nvsClosing,

    ownCurrentValue,

    nvsCurrentValue,

    totalCurrentValue:
      ownCurrentValue +
      nvsCurrentValue,

    ownProfit,

    nvsProfit,

    totalProfit:
      ownProfit +
      nvsProfit,
  };
}
