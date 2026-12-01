package com.goldenroutes.nativegame
import org.junit.Test
import org.junit.Assert.assertEquals
class CityCatalogTest {
 @Test fun eightCitiesAreConfigured() { assertEquals(8, cities.size) }
 @Test fun cityNamesAreUnique() { assertEquals(cities.size, cities.map { it.name }.toSet().size) }
}

 @Test fun everyCityHasOwnNpcAndMissionBrief() {
  val names = cities.map { npcFor(it.name) }
  val missions = cities.map { missionFor(it.name) }
  assertEquals(8, names.toSet().size)
  assertEquals(8, missions.toSet().size)
 }
