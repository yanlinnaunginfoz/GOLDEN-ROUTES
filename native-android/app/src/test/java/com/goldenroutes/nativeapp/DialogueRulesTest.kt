package com.goldenroutes.nativeapp

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class DialogueRulesTest {
    @Test fun eachNpcHasTwoChoices() {
        for (npc in 0..2) assertEquals(2, DialogueRules.choices(npc, 0).size)
    }

    @Test fun trustChangesAreNonNegativeAndChoicesHaveReplies() {
        DialogueRules.choices(0, 0).forEach {
            assertTrue(it.trustChange > 0)
            assertTrue(it.reply.isNotBlank())
        }
    }

    @Test fun highTrustChangesMayThazinDialogue() {
        val new = DialogueRules.choices(0, 30)
        val initial = DialogueRules.choices(0, 0)
        assertTrue(new.first().reply != initial.first().reply)
    }

    @Test fun invalidNpcHasNoChoices() {
        assertTrue(DialogueRules.choices(-1, 0).isEmpty())
        assertTrue(DialogueRules.choices(3, 0).isEmpty())
    }
}
