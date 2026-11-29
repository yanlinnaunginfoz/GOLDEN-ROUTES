package com.goldenroutes.nativeapp

/**
 * Backward-compatible save normalization.
 * Version 0 is the original native save format; its keys are retained and
 * normalized in-place on the next save rather than discarded.
 */
internal object SaveMigration {
    const val CURRENT_VERSION = 1
    private const val MAX_QUANTITY = 1_000_000
    private const val MAX_COST_BASIS = 1_000_000_000L

    data class Inventory(val quantity: Int, val costBasis: Long)

    fun inventory(rawQuantity: Int, rawCostBasis: Long): Inventory {
        val quantity = rawQuantity.coerceIn(0, MAX_QUANTITY)
        val basis = rawCostBasis.coerceIn(0L, MAX_COST_BASIS)
        // A zero-quantity stack cannot retain orphaned purchase cost.
        return if (quantity == 0) Inventory(0, 0L) else Inventory(quantity, basis)
    }

    fun wallet(rawWallet: Long): Long = rawWallet.coerceAtLeast(0L)
    fun city(rawCity: Int, cityCount: Int): Int {
        require(cityCount > 0)
        return rawCity.coerceIn(0, cityCount - 1)
    }
}
