package com.goldenroutes.nativegame

internal data class EconomyState(
    val cash: Long,
    val deposit: Long,
    val inventory: Int,
    val missionDone: Boolean
)

internal fun buyGoods(state: EconomyState, price: Long = 10_000L): EconomyState =
    if (price > 0 && state.cash >= price) state.copy(cash = state.cash - price, inventory = state.inventory + 1) else state

internal fun sellGoods(state: EconomyState, price: Long = 14_000L): EconomyState =
    if (price > 0 && state.inventory > 0) state.copy(cash = state.cash + price, inventory = state.inventory - 1) else state

internal fun depositFunds(state: EconomyState, requested: Long = 50_000L): EconomyState {
    val amount = minOf(state.cash, requested.coerceAtLeast(0L))
    return state.copy(cash = state.cash - amount, deposit = state.deposit + amount)
}

internal fun withdrawFunds(state: EconomyState, requested: Long = 50_000L): EconomyState {
    val amount = minOf(state.deposit, requested.coerceAtLeast(0L))
    return state.copy(cash = state.cash + amount, deposit = state.deposit - amount)
}

internal fun claimMissionReward(state: EconomyState, reward: Long = 25_000L): EconomyState =
    if (state.missionDone || state.inventory < 1 || reward < 0L) state
    else state.copy(cash = state.cash + reward, inventory = state.inventory - 1, missionDone = true)

internal fun vehicleForTravel(selectedVehicle: String): String =
    if (selectedVehicle == "သင်္ဘော") "သင်္ဘော" else "ကား"

internal fun travelPosition(fromX: Float, fromY: Float, toX: Float, toY: Float, progress: Float): Pair<Float, Float> {
    val p = progress.coerceIn(0f, 1f)
    return (fromX + (toX - fromX) * p) to (fromY + (toY - fromY) * p)
}


internal data class SlotSnapshot(
    val city: String,
    val cash: Long,
    val deposit: Long,
    val inventory: Int,
    val missionDone: Boolean,
    val vehicle: String,
    val updated: Long,
    val inventoryItems: Map<String, Int> = emptyMap(),
    val missionProgress: Map<String, Int> = emptyMap(),
    val completedMissions: Set<String> = emptySet()
)

internal object SlotSnapshotCodec {
    private fun escape(value: String): String =
        java.net.URLEncoder.encode(value, "UTF-8")

    private fun unescape(value: String): String =
        java.net.URLDecoder.decode(value, "UTF-8")

    private fun encodeCounts(values: Map<String, Int>): String =
        values.toSortedMap().entries.joinToString(";") { "${escape(it.key)}:${it.value}" }

    private fun decodeCounts(value: String): Map<String, Int> =
        if (value.isBlank()) emptyMap() else value.split(';').mapNotNull { entry ->
            val parts = entry.split(':', limit = 2)
            if (parts.size != 2) null
            else runCatching { unescape(parts[0]) to parts[1].toInt().coerceAtLeast(0) }.getOrNull()
        }.toMap()

    fun encode(slot: SlotSnapshot): String = listOf(
        escape(slot.city), slot.cash.toString(), slot.deposit.toString(),
        slot.inventory.coerceAtLeast(0).toString(), slot.missionDone.toString(),
        escape(slot.vehicle), slot.updated.toString(),
        encodeCounts(slot.inventoryItems), encodeCounts(slot.missionProgress),
        slot.completedMissions.sorted().joinToString(";") { escape(it) }
    ).joinToString("|")

    fun decode(raw: String): SlotSnapshot? = runCatching {
        val fields = raw.split('|')
        require(fields.size >= 7)
        SlotSnapshot(
            city = unescape(fields[0]),
            cash = fields[1].toLong(),
            deposit = fields[2].toLong(),
            inventory = fields[3].toInt().coerceAtLeast(0),
            missionDone = fields[4].toBooleanStrict(),
            vehicle = unescape(fields[5]),
            updated = fields[6].toLong(),
            inventoryItems = fields.getOrNull(7)?.let(::decodeCounts) ?: emptyMap(),
            missionProgress = fields.getOrNull(8)?.let(::decodeCounts) ?: emptyMap(),
            completedMissions = fields.getOrNull(9)
                ?.takeIf { it.isNotBlank() }
                ?.split(';')
                ?.map(::unescape)
                ?.toSet() ?: emptySet()
        )
    }.getOrNull()
}
