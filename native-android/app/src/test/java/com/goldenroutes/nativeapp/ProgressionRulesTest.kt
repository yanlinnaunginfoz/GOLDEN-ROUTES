package com.goldenroutes.nativeapp

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ProgressionRulesTest {
    @Test fun firstMissionRequiresMeetingMayThazin() {
        assertFalse(ProgressionRules.isMissionUnlocked(0, false, listOf(false, false, false)))
        assertTrue(ProgressionRules.isMissionUnlocked(0, true, listOf(false, false, false)))
    }

    @Test fun laterMissionsUnlockInSequence() {
        val done = listOf(false, false, false)
        assertFalse(ProgressionRules.isMissionUnlocked(1, true, done))
        assertFalse(ProgressionRules.isMissionUnlocked(2, true, listOf(true, false, false)))
        assertTrue(ProgressionRules.isMissionUnlocked(1, true, listOf(true, false, false)))
        assertTrue(ProgressionRules.isMissionUnlocked(2, true, listOf(true, true, false)))
    }

    @Test fun invalidMissionIndicesStayLocked() {
        assertFalse(ProgressionRules.isMissionUnlocked(-1, true, listOf(false)))
        assertFalse(ProgressionRules.isMissionUnlocked(1, true, listOf(false)))
    }
}
