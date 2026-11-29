package com.goldenroutes.nativeapp

/**
 * Story gates for delivery missions.
 * Mission 1 starts after meeting မေသဇင်; later missions unlock in order.
 */
internal object ProgressionRules {
    fun isMissionUnlocked(index: Int, metMayThazin: Boolean, completed: List<Boolean>): Boolean {
        if (index < 0 || index >= completed.size) return false
        if (index == 0) return metMayThazin
        return completed.take(index).all { it }
    }
}
