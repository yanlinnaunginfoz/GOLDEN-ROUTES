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


internal data class ItemTradeResult(val cash: Long, val inventoryItems: Map<String, Int>) {
    val inventory: Int get() = inventoryItems.values.sum()
}

internal fun buyInventoryItem(
    cash: Long,
    inventoryItems: Map<String, Int>,
    item: String,
    price: Long = 10_000L
): ItemTradeResult =
    if (item.isNotBlank() && price > 0L && cash >= price) {
        ItemTradeResult(cash - price, inventoryItems + (item to ((inventoryItems[item] ?: 0) + 1)))
    } else ItemTradeResult(cash, inventoryItems)

internal fun sellInventoryItem(
    cash: Long,
    inventoryItems: Map<String, Int>,
    item: String,
    price: Long = 14_000L
): ItemTradeResult {
    val count = inventoryItems[item] ?: 0
    if (item.isBlank() || price <= 0L || count <= 0) return ItemTradeResult(cash, inventoryItems)
    val remaining = count - 1
    val updated = if (remaining == 0) inventoryItems - item else inventoryItems + (item to remaining)
    return ItemTradeResult(cash + price, updated)
}

/** SharedPreferences-backed through callbacks in the app and in-memory in unit tests. */
internal class SlotSnapshotStore(
    private val readRaw: (Int) -> String?,
    private val writeRaw: (Int, String) -> Unit
) {
    fun save(index: Int, snapshot: SlotSnapshot) {
        require(index in 1..3) { "Save slot must be between 1 and 3" }
        writeRaw(index, SlotSnapshotCodec.encode(snapshot))
    }

    fun load(index: Int): SlotSnapshot? {
        require(index in 1..3) { "Save slot must be between 1 and 3" }
        return readRaw(index)?.let(SlotSnapshotCodec::decode)
    }

    fun latest(): Pair<Int, SlotSnapshot>? =
        (1..3).mapNotNull { index -> load(index)?.let { index to it } }
            .maxByOrNull { it.second.updated }
}
