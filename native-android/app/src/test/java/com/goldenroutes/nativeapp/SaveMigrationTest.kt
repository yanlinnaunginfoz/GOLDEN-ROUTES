package com.goldenroutes.nativeapp

import org.junit.Assert.assertEquals
import org.junit.Test

class SaveMigrationTest {
    @Test fun legacyInventoryIsPreserved() {
        assertEquals(SaveMigration.Inventory(4, 12500L), SaveMigration.inventory(4, 12500L))
    }

    @Test fun negativeAndOversizedInventoryValuesAreClamped() {
        assertEquals(SaveMigration.Inventory(0, 0L), SaveMigration.inventory(-9, -100L))
        assertEquals(SaveMigration.Inventory(1_000_000, 1_000_000_000L),
            SaveMigration.inventory(Int.MAX_VALUE, Long.MAX_VALUE))
    }

    @Test fun zeroQuantityClearsOrphanedCostBasis() {
        assertEquals(SaveMigration.Inventory(0, 0L), SaveMigration.inventory(0, 9000L))
    }

    @Test fun walletAndCityAreNormalized() {
        assertEquals(0L, SaveMigration.wallet(-500L))
        assertEquals(5, SaveMigration.city(99, 6))
        assertEquals(0, SaveMigration.city(-1, 6))
    }
}
