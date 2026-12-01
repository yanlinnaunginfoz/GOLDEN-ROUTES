package com.goldenroutes.nativegame

import org.junit.Test
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue

class CityCatalogTest {
 @Test fun eightCitiesAreConfigured() { assertEquals(8, cities.size) }
 @Test fun cityNamesAreUnique() { assertEquals(cities.size, cities.map { it.name }.toSet().size) }
 @Test fun everyCityHasOwnNpcAndMissionBrief() {
  val names = cities.map { npcFor(it.name) }
  val missions = cities.map { missionFor(it.name) }
  assertEquals(8, names.toSet().size)
  assertEquals(8, missions.toSet().size)
 }
 @Test fun saveSnapshotCarriesAllSlotFields() {
  val slot = SlotSnapshot("Yangon", 120_000L, 45_000L, 3, true, "သင်္ဘော", 99L,
   mapOf("ဆန်" to 2, "ပိုးထည်" to 1),
   mapOf("Yangon" to 2, "Mandalay" to 1), setOf("Yangon"))
  assertEquals("Yangon", slot.city)
  assertEquals(120_000L, slot.cash)
  assertEquals(45_000L, slot.deposit)
  assertEquals(3, slot.inventory)
  assertEquals(true, slot.missionDone)
  assertEquals("သင်္ဘော", slot.vehicle)
  assertEquals(mapOf("ဆန်" to 2, "ပိုးထည်" to 1), slot.inventoryItems)
  assertEquals(mapOf("Yangon" to 2, "Mandalay" to 1), slot.missionProgress)
  assertEquals(setOf("Yangon"), slot.completedMissions)
 }
 @Test fun saveSlotCodecRoundTripsEveryGameFieldIncludingBankAndVehicle() {
  val original = SlotSnapshot("Mawlamyine", 987_654L, 123_456L, 4, true, "သင်္ဘော", 123L,
   mapOf("ဆန်" to 2, "ပိုးထည်" to 1, "လက်ဖက်" to 1),
   mapOf("Yangon" to 1, "Mandalay" to 3), setOf("Yangon", "Taunggyi"))
  assertEquals(original, SlotSnapshotCodec.decode(SlotSnapshotCodec.encode(original)))
 }
 @Test fun threeSlotsStayIsolatedAndContinueRestoresMostRecentlySavedSlot() {
  val backing=mutableMapOf<Int,String>()
  val store=SlotSnapshotStore(readRaw={backing[it]},writeRaw={index,raw->backing[index]=raw})
  val slot1=SlotSnapshot("Yangon",100_000L,20_000L,2,false,"ကား",100L,mapOf("ဆန်" to 2),mapOf("Yangon" to 1),emptySet())
  val slot2=SlotSnapshot("Mandalay",200_000L,40_000L,1,true,"သင်္ဘော",200L,mapOf("ပိုးထည်" to 1),mapOf("Mandalay" to 2),setOf("Mandalay"))
  val slot3=SlotSnapshot("Inle",300_000L,60_000L,3,false,"ကား",300L,mapOf("လက်ဖက်" to 3),mapOf("Inle" to 3),emptySet())
  store.save(1,slot1);store.save(2,slot2);store.save(3,slot3)
  assertEquals(slot1,store.load(1))
  assertEquals(slot2,store.load(2))
  assertEquals(slot3,store.load(3))
  assertEquals(3,store.latest()?.first)
  assertEquals(slot3,store.latest()?.second)
  store.save(2,slot2.copy(cash=250_000L,updated=400L))
  assertEquals(2,store.latest()?.first)
  assertEquals(250_000L,store.latest()?.second?.cash)
  assertEquals(slot1,store.load(1))
  assertEquals(slot3,store.load(3))
 }
 @Test fun invalidSlotIndexesAreRejected() {
  val store=SlotSnapshotStore({null},{_,_->})
  assertTrue(runCatching { store.load(0) }.isFailure)
  assertTrue(runCatching { store.save(4,SlotSnapshot("Yangon",1,0,0,false,"ကား",1)) }.isFailure)
 }
 @Test fun saveSlotCodecReadsLegacySevenFieldSnapshot() {
  val restored = SlotSnapshotCodec.decode("Yangon|500000|10000|2|false|%E1%80%80%E1%80%B0|99")
  assertTrue(restored != null)
  assertEquals(emptyMap<String, Int>(), restored?.inventoryItems)
  assertEquals(emptyMap<String, Int>(), restored?.missionProgress)
 }
 @Test fun marketBuyAndSellUpdateCashAndInventory() {
  val bought = buyGoods(EconomyState(50_000L, 0L, 0, false))
  assertEquals(40_000L, bought.cash)
  assertEquals(1, bought.inventory)
  val sold = sellGoods(bought)
  assertEquals(54_000L, sold.cash)
  assertEquals(0, sold.inventory)
 }
 @Test fun buyingAndSellingPreservesTheChosenInventoryItemType() {
  val bought=buyInventoryItem(50_000L,emptyMap(),"ပိုးထည်")
  assertEquals(40_000L,bought.cash)
  assertEquals(mapOf("ပိုးထည်" to 1),bought.inventoryItems)
  val tea=buyInventoryItem(bought.cash,bought.inventoryItems,"လက်ဖက်")
  assertEquals(mapOf("ပိုးထည်" to 1,"လက်ဖက်" to 1),tea.inventoryItems)
  val sold=sellInventoryItem(tea.cash,tea.inventoryItems,"ပိုးထည်")
  assertEquals(44_000L,sold.cash)
  assertEquals(mapOf("လက်ဖက်" to 1),sold.inventoryItems)
  assertEquals(1,sold.inventory)
 }
 @Test fun marketRejectsUnaffordableBuyAndEmptySell() {
  val poor = EconomyState(5_000L, 0L, 0, false)
  assertEquals(poor, buyGoods(poor))
  assertEquals(poor, sellGoods(poor))
  assertEquals(5_000L,buyInventoryItem(5_000L,emptyMap(),"ဆန်").cash)
  assertEquals(emptyMap<String,Int>(),sellInventoryItem(5_000L,emptyMap(),"ဆန်").inventoryItems)
 }
 @Test fun bankDepositAndWithdrawPreserveTotalFundsAndSavedBalances() {
  val initial = EconomyState(100_000L, 20_000L, 2, false)
  val deposited = depositFunds(initial)
  assertEquals(50_000L, deposited.cash)
  assertEquals(70_000L, deposited.deposit)
  val withdrawn = withdrawFunds(deposited)
  assertEquals(100_000L, withdrawn.cash)
  assertEquals(20_000L, withdrawn.deposit)
  val saved=SlotSnapshotCodec.decode(SlotSnapshotCodec.encode(
   SlotSnapshot("Yangon",withdrawn.cash,withdrawn.deposit,2,false,"ကား",500L,mapOf("ဆန်" to 2),emptyMap(),emptySet())))
  assertEquals(100_000L,saved?.cash)
  assertEquals(20_000L,saved?.deposit)
 }
 @Test fun missionRewardRequiresGoodsAndConsumesOneUnit() {
  val noGoods = EconomyState(10_000L, 0L, 0, false)
  assertEquals(noGoods, claimMissionReward(noGoods))
  val initial = EconomyState(10_000L, 0L, 1, false)
  val first = claimMissionReward(initial)
  assertEquals(35_000L, first.cash)
  assertEquals(0, first.inventory)
  assertEquals(true, first.missionDone)
  assertEquals(first, claimMissionReward(first))
 }
 @Test fun vehicleChoiceAndTravelAnimationUseSelectedVehicleAndProgress() {
  assertEquals("သင်္ဘော", vehicleForTravel("သင်္ဘော"))
  assertEquals("ကား", vehicleForTravel("ကား"))
  val saved=SlotSnapshotCodec.decode(SlotSnapshotCodec.encode(
   SlotSnapshot("Mandalay",50_000L,30_000L,0,false,"သင်္ဘော",50L,emptyMap(),emptyMap(),emptySet())))
  assertEquals("သင်္ဘော",saved?.vehicle)
  assertEquals(0.5f to 0.5f, travelPosition(0f, 0f, 1f, 1f, 0.5f))
  assertNotEquals(0f to 0f, travelPosition(0f, 0f, 1f, 1f, 0.5f))
 }
}


    @org.junit.Test
    fun cityRouteTravelDurationIsDistanceBased() {
        val yangon = cities.first { it.name == "Yangon" }
        val taunggyi = cities.first { it.name == "Taunggyi" }
        val mandalay = cities.first { it.name == "Mandalay" }
        val start = routePosition(yangon, taunggyi, 0f)
        val end = routePosition(yangon, taunggyi, 1f)
        assertEquals(yangon.x, start.first, 0.0001f)
        assertEquals(yangon.y, start.second, 0.0001f)
        assertEquals(taunggyi.x, end.first, 0.0001f)
        assertEquals(taunggyi.y, end.second, 0.0001f)
        assertTrue(travelDurationMillis(yangon, taunggyi) > travelDurationMillis(mandalay, taunggyi))
        assertTrue(travelDurationMillis(yangon, taunggyi) in 4500L..12000L)
    }

}
