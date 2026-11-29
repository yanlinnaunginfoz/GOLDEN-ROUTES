package com.goldenroutes.nativeapp

/** Pure money/inventory calculations shared by gameplay and JVM unit tests. */
internal object TradingMath {
    fun purchaseUnits(requested: Int, current: Int, maxQuantity: Int): Int {
        require(requested >= 0)
        require(current >= 0)
        require(maxQuantity >= 0)
        return requested.coerceAtMost((maxQuantity - current).coerceAtLeast(0))
    }

    fun safeAdd(a: Long, b: Long): Long = when {
        b > 0L && a > Long.MAX_VALUE - b -> Long.MAX_VALUE
        b < 0L && a < Long.MIN_VALUE - b -> Long.MIN_VALUE
        else -> a + b
    }

    fun averageUnitCost(totalBasis: Long, quantity: Int): Long {
        require(totalBasis >= 0L)
        require(quantity > 0)
        return totalBasis / quantity.toLong()
    }

    fun allocateCostBasis(totalBasis: Long, quantity: Int, units: Int): Long {
        require(totalBasis >= 0L)
        require(quantity > 0)
        require(units in 0..quantity)
        if (units == quantity) return totalBasis
        return (totalBasis / quantity.toLong()) * units.toLong() +
            ((totalBasis % quantity.toLong()) * units.toLong()) / quantity.toLong()
    }

    fun realizedProfit(proceeds: Long, allocatedCost: Long): Long = proceeds - allocatedCost
}
