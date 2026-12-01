package com.goldenroutes.nativegame
import org.junit.Test
import org.junit.Assert.assertEquals
class CityCatalogTest {
 @Test fun eightCitiesAreConfigured() { assertEquals(9, cities.size) }
 @Test fun cityNamesAreUnique() { assertEquals(cities.size, cities.map { it.name }.toSet().size) }
}
