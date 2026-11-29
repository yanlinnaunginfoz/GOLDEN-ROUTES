package com.goldenroutes.nativeapp

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class DialogueRulesTest {
    @Test fun eachNpcStartsWithTwoChoices() {
        for (npc in 0..2) assertEquals(2, DialogueRules.choices(npc, 0).size)
    }

    @Test fun trustChangesArePositiveAndRepliesArePresent() {
        for (npc in 0..2) DialogueRules.choices(npc, 0).forEach {
            assertTrue(it.trustChange > 0)
            assertTrue(it.reply.isNotBlank())
            assertTrue(it.id.isNotBlank())
        }
    }

    @Test fun highTrustChangesMayThazinDialogue() {
        val new = DialogueRules.choices(0, 30)
        val initial = DialogueRules.choices(0, 0)
        assertTrue(new.first().reply != initial.first().reply)
    }

    @Test fun completedTopicsCannotBeRepeatedForTrust() {
        val initial = DialogueRules.choices(0, 0)
        val afterFirst = DialogueRules.choices(0, 0, setOf(initial.first().id))
        assertEquals(1, afterFirst.size)
        assertTrue(afterFirst.none { it.id == initial.first().id })
        assertTrue(DialogueRules.choices(0, 0, initial.map { it.id }.toSet()).isEmpty())
    }

    @Test fun invalidNpcHasNoChoices() {
        assertTrue(DialogueRules.choices(-1, 0).isEmpty())
        assertTrue(DialogueRules.choices(3, 0).isEmpty())
    }
}
