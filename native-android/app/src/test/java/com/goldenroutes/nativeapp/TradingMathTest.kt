package com.goldenroutes.nativeapp

import org.junit.Assert.assertEquals
import org.junit.Test

class TradingMathTest {
    @Test fun safeAddSaturatesPositiveOverflow() {
        assertEquals(Long.MAX_VALUE, TradingMath.safeAdd(Long.MAX_VALUE - 2, 5))
    }

    @Test fun safeAddSaturatesNegativeOverflow() {
        assertEquals(Long.MIN_VALUE, TradingMath.safeAdd(Long.MIN_VALUE + 2, -5))
    }

    @Test fun averageUnitCostUsesActualCostBasis() {
        assertEquals(1250L, TradingMath.averageUnitCost(5000L, 4))
    }

    @Test fun allocateAllUnitsReturnsExactRemainingBasis() {
        assertEquals(5001L, TradingMath.allocateCostBasis(5001L, 3, 3))
    }

    @Test fun partialAllocationDoesNotExceedBasis() {
        val allocated = TradingMath.allocateCostBasis(5001L, 3, 2)
        assertEquals(3334L, allocated)
        assert(allocated <= 5001L)
    }

    @Test fun realizedProfitCanBeLoss() {
        assertEquals(-300L, TradingMath.realizedProfit(700L, 1000L))
    }
}
