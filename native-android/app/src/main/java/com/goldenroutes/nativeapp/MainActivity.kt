package com.goldenroutes.nativeapp

import android.os.Bundle
import android.content.Context
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

private val hubs = listOf("ရန်ကုန်", "မန္တလေး", "ပုဂံ", "ပုသိမ်", "တောင်ကြီး", "မော်လမြိုင်")
private val goods = listOf("ဆန်", "လက်ဖက်", "ပဲ", "သစ်", "အထည်", "ဆား")
private fun price(item: Int, city: Int): Long = 12000L + item * 6500L + city * 1800L
private fun fmt(v: Long) = "%,d ကျပ်".format(v)
private fun safeAdd(a: Long, b: Long): Long = when {
    b > 0L && a > Long.MAX_VALUE - b -> Long.MAX_VALUE
    b < 0L && a < Long.MIN_VALUE - b -> Long.MIN_VALUE
    else -> a + b
}
private data class DeliveryMission(val title: String, val origin: Int, val destination: Int, val good: Int, val amount: Int, val reward: Long)
private val missions = listOf(
    DeliveryMission("ရန်ကုန်မှ မန္တလေးသို့ ဆန်ပို့ဆောင်ရန်", 0, 1, 0, 2, 85000L),
    DeliveryMission("မန္တလေးမှ ပုဂံသို့ လက်ဖက်ပို့ဆောင်ရန်", 1, 2, 1, 2, 110000L),
    DeliveryMission("ပုသိမ်မှ ရန်ကုန်သို့ ပဲပို့ဆောင်ရန်", 3, 0, 2, 3, 90000L)
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { NativeGame(this) }
    }
}

@Composable
private fun NativeGame(context: Context) {
    val prefs = remember { context.getSharedPreferences("golden_routes_native", Context.MODE_PRIVATE) }
    var wallet by remember { mutableLongStateOf(prefs.getLong("wallet", 500000L).coerceAtLeast(0L)) }
    var city by remember { mutableIntStateOf(prefs.getInt("city", 0).coerceIn(0, hubs.lastIndex)) }
    val quantities = remember { mutableStateListOf<Int>().apply { goods.indices.forEach { add(prefs.getInt("qty_$it", 0).coerceIn(0, 1000000)) } } }
    val bases = remember { mutableStateListOf<Long>().apply { goods.indices.forEach { add(prefs.getLong("basis_$it", 0L).coerceIn(0L, 1_000_000_000L)) } } }
    var screen by remember { mutableStateOf("map") }
    var status by remember { mutableStateOf("ကုန်သွယ်ခရီးကို စတင်ပါ။") }
    var trades by remember { mutableIntStateOf(prefs.getInt("trades", 0).coerceAtLeast(0)) }
    var realized by remember { mutableLongStateOf(prefs.getLong("realized", 0L)) }
    var activeMission by remember { mutableIntStateOf(prefs.getInt("active_mission", -1).coerceIn(-1, missions.lastIndex)) }
    val completedMissions = remember { mutableStateListOf<Boolean>().apply { missions.indices.forEach { add(prefs.getBoolean("mission_done_$it", false)) } } }

    fun persist() {
        val edit = prefs.edit().putLong("wallet", wallet).putInt("city", city).putInt("trades", trades).putLong("realized", realized).putInt("active_mission", activeMission)
        goods.indices.forEach { edit.putInt("qty_$it", quantities[it]).putLong("basis_$it", bases[it]) }\n        missions.indices.forEach { edit.putBoolean("mission_done_$it", completedMissions[it]) }
        edit.apply()
    }
    fun buy(i: Int) {
        val p = price(i, city)
        if (quantities[i] >= 1_000_000) { status = "ကုန်ပစ္စည်းအများဆုံး ပမာဏသို့ ရောက်နေပါပြီ။"; return }
        if (wallet < p) { status = "ငွေမလုံလောက်ပါ။"; return }
        val oldCost = bases[i]
        val newCost = oldCost + p
        if (newCost < oldCost || newCost > 1_000_000_000L) { status = "ကုန်ကျစရိတ်ကန့်သတ်ချက် ကျော်လွန်နေပါသည်။"; return }
        wallet -= p
        quantities[i] += 1
        bases[i] = newCost
        trades += 1
        status = "${goods[i]} ၁ ခု ဝယ်ယူပြီး — ${fmt(p)}"
        persist()
    }
    fun acceptMission(index: Int) {
        if (index !in missions.indices || completedMissions[index]) return
        if (activeMission != -1) { status = "လက်ရှိတာဝန်ကို အရင်ပြီးစီးပါ။"; return }
        val mission = missions[index]
        if (city != mission.origin) { status = "${hubs[mission.origin]} မြို့သို့ အရင်သွားပါ။"; return }
        activeMission = index
        status = "တာဝန်လက်ခံပြီးပါပြီ။ ${goods[mission.good]} ${mission.amount} ခု ပြင်ဆင်ပါ။"
        persist()
    }
    fun deliverMission() {
        if (activeMission !in missions.indices) return
        val mission = missions[activeMission]
        if (city != mission.destination) { status = "${hubs[mission.destination]} သို့ သွားရောက်ပြီးမှ ပို့ဆောင်နိုင်ပါမည်။"; return }
        val i = mission.good
        if (quantities[i] < mission.amount) { status = "${goods[i]} ${mission.amount} ခု လိုအပ်ပါသည်။"; return }
        val allocatedCost = (bases[i] * mission.amount.toLong()) / quantities[i].toLong()
        quantities[i] -= mission.amount
        bases[i] = (bases[i] - allocatedCost).coerceAtLeast(0L)
        wallet = safeAdd(wallet, mission.reward)
        realized = safeAdd(realized, mission.reward - allocatedCost)
        completedMissions[activeMission] = true
        val finished = mission.title
        activeMission = -1
        trades += 1
        status = "တာဝန်ပြီးမြောက်ပါပြီ — $finished · ဆုကြေး ${fmt(mission.reward)}"
        persist()
    }
    fun sell(i: Int) {
        if (quantities[i] <= 0) { status = "ရောင်းရန် ကုန်ပစ္စည်းမရှိပါ။"; return }
        val proceeds = price(i, city)
        val averageCost = bases[i] / quantities[i]
        val profit = proceeds - averageCost
        wallet = safeAdd(wallet, proceeds)
        bases[i] = (bases[i] - averageCost).coerceAtLeast(0L)
        quantities[i] -= 1
        realized = safeAdd(realized, profit)
        trades += 1
        status = "${goods[i]} ၁ ခု ရောင်းပြီး — ${fmt(proceeds)}၊ အမြတ်/အရှုံး ${fmt(profit)}"
        persist()
    }

    MaterialTheme(colorScheme = darkColorScheme(primary=Color(0xFFFFC857), background=Color(0xFF101820), surface=Color(0xFF182632))) {
        Column(Modifier.fillMaxSize().background(Color(0xFF101820)).padding(16.dp)) {
            Text("GOLDEN ROUTES", color=Color(0xFFFFC857), fontSize=24.sp, fontWeight=FontWeight.Bold)
            Text("THE MYANMAR TRADING ADVENTURE · NATIVE ANDROID", color=Color.LightGray, fontSize=10.sp)
            Spacer(Modifier.height(12.dp))
            Card(colors=CardDefaults.cardColors(containerColor=Color(0xFF233746)), modifier=Modifier.fillMaxWidth()) {
                Column(Modifier.padding(14.dp)) {
                    Text("ငွေလက်ကျန်", color=Color.LightGray)
                    Text(fmt(wallet), color=Color(0xFFFFC857), fontSize=24.sp, fontWeight=FontWeight.Bold)
                    Text("လက်ရှိမြို့ — ${hubs[city]}", color=Color.White)
                    Text("စုစုပေါင်း အမြတ်/အရှုံး — ${fmt(realized)} · အရောင်းအဝယ် $trades ကြိမ်", color=Color(0xFFB8D8C0), fontSize=12.sp)
                }
            }
            Spacer(Modifier.height(10.dp))
            Row(horizontalArrangement=Arrangement.spacedBy(5.dp)) {
                listOf("map" to "မြို့များ", "market" to "ဈေးကွက်", "bag" to "ကုန်စာရင်း", "missions" to "တာဝန်များ").forEach { (key,label) ->
                    Button(onClick={screen=key}, modifier=Modifier.weight(1f), contentPadding=PaddingValues(horizontal=4.dp)) { Text(label,fontSize=12.sp) }
                }
            }
            Spacer(Modifier.height(8.dp))
            when(screen) {
                "map" -> {
                    NativeMap(city, onCity={ dest ->
                        if(dest==city) status="ဒီမြို့မှာ ရှိနေပြီးသားပါ။"
                        else {
                            val fare=5000L + kotlin.math.abs(dest-city)*3000L
                            if(wallet>=fare) { wallet-=fare; city=dest; status="${hubs[dest]} သို့ ခရီးရောက်ပါပြီ။ ခရီးစရိတ် ${fmt(fare)}"; persist() }
                            else status="ခရီးစရိတ် မလုံလောက်ပါ။"
                        }
                    })
                    Text(status,color=Color.White, modifier=Modifier.padding(8.dp))
                }
                "market" -> {
                    Text("ကုန်ပစ္စည်း ဝယ်ယူခြင်း", color=Color.White, fontSize=18.sp)
                    LazyColumn {
                        itemsIndexed(goods) { i,item ->
                            val p=price(i,city)
                            Card(Modifier.fillMaxWidth().padding(vertical=4.dp),colors=CardDefaults.cardColors(containerColor=Color(0xFF233746))) {
                                Row(Modifier.padding(10.dp),verticalAlignment=Alignment.CenterVertically) {
                                    Column(Modifier.weight(1f)){ Text(item,color=Color.White,fontWeight=FontWeight.Bold); Text(fmt(p),color=Color(0xFFFFC857)); Text("ပိုင်ဆိုင်မှု: ${quantities[i]} ခု",color=Color.LightGray,fontSize=11.sp) }
                                    Button(onClick={buy(i)},enabled=wallet>=p && quantities[i]<1_000_000){Text("ဝယ်")}
                                }
                            }
                        }
                    }
                }
                else -> {
                    Text("ကုန်စာရင်း / ရောင်းချခြင်း",color=Color.White,fontSize=20.sp)
                    LazyColumn {
                        itemsIndexed(goods) { i,item ->
                            if (quantities[i] > 0) {
                                val average = bases[i] / quantities[i]
                                val current = price(i,city)
                                Card(Modifier.fillMaxWidth().padding(vertical=4.dp),colors=CardDefaults.cardColors(containerColor=Color(0xFF233746))) {
                                    Row(Modifier.padding(10.dp),verticalAlignment=Alignment.CenterVertically) {
                                        Column(Modifier.weight(1f)) {
                                            Text("$item · ${quantities[i]} ခု",color=Color.White,fontWeight=FontWeight.Bold)
                                            Text("ပျမ်းမျှဝယ်ဈေး ${fmt(average)}",color=Color.LightGray,fontSize=11.sp)
                                            Text("ယခုရောင်းဈေး ${fmt(current)}",color=Color(0xFFFFC857),fontSize=12.sp)
                                        }
                                        Button(onClick={sell(i)}){Text("၁ ခုရောင်း")}
                                    }
                                }
                            }
                        }
                        item {
                            if (quantities.all { it == 0 }) Text("ကုန်ပစ္စည်း မရှိသေးပါ။ ဈေးကွက်မှ ဝယ်ယူပါ။",color=Color.White)
                        }
                    }
                }
            }
            Spacer(Modifier.height(8.dp))
            Text(status,color=Color(0xFFB8D8C0),fontSize=12.sp)
        }
    }
}

@Composable
private fun NativeMap(current: Int, onCity:(Int)->Unit) {
    val positions=listOf(Offset(.16f,.72f),Offset(.63f,.26f),Offset(.45f,.50f),Offset(.12f,.40f),Offset(.80f,.55f),Offset(.75f,.85f))
    Box(Modifier.fillMaxWidth().height(300.dp).background(Color(0xFF183542),RoundedCornerShape(18.dp))) {
        Canvas(Modifier.fillMaxSize()) {
            val pts=positions.map { Offset(it.x*size.width,it.y*size.height) }
            val path=Path().apply { moveTo(pts[0].x,pts[0].y); lineTo(pts[1].x,pts[1].y); lineTo(pts[2].x,pts[2].y); lineTo(pts[3].x,pts[3].y); lineTo(pts[4].x,pts[4].y); lineTo(pts[5].x,pts[5].y) }
            drawPath(path,Color(0xFF608C9C),style=Stroke(width=4f))
            pts.forEachIndexed { i,p -> drawCircle(if(i==current) Color(0xFFFFC857) else Color.White,radius=if(i==current)18f else 12f,center=p) }
        }
        Column(Modifier.align(Alignment.BottomCenter).padding(8.dp)) {
            Text("ခရီးသွားရန် မြို့ကို ရွေးပါ",color=Color.White)
            Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(3.dp)) {
                hubs.forEachIndexed { i,name ->
                    TextButton(onClick={onCity(i)},modifier=Modifier.weight(1f),contentPadding=PaddingValues(horizontal=0.dp)) { Text(name,fontSize=9.sp,color=Color.White) }
                }
            }
        }
    }
}
