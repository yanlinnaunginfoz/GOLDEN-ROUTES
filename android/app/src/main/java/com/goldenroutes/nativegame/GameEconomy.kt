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
