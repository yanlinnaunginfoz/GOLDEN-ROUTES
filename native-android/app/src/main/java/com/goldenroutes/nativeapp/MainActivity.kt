package com.goldenroutes.nativeapp

import android.os.Bundle
import android.content.Context
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.layout.*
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
// City-specific market prices (MMK per unit). Each market reflects local supply and demand.
private val marketPrices = arrayOf(
    longArrayOf(14500, 27000, 18500, 42000, 36000, 21000), // Yangon
    longArrayOf(16500, 23500, 22000, 39000, 34000, 24000), // Mandalay
    longArrayOf(19000, 31000, 20500, 47000, 37000, 25000), // Bagan
    longArrayOf(13500, 29000, 17000, 38000, 33000, 19500), // Pathein
    longArrayOf(18000, 22000, 25500, 44000, 35000, 27500), // Taunggyi
    longArrayOf(15500, 26000, 21000, 40500, 32500, 23000)  // Mawlamyine
)
private fun price(item: Int, city: Int): Long = marketPrices.getOrNull(city)?.getOrNull(item)?.toLong() ?: 0L
private fun fmt(v: Long) = "%,d ကျပ်".format(v)
private val travelFares = arrayOf(
    longArrayOf(0, 14000, 11000, 9000, 18000, 16000),
    longArrayOf(14000, 0, 8000, 17000, 12000, 19000),
    longArrayOf(11000, 8000, 0, 13000, 15000, 17000),
    longArrayOf(9000, 17000, 13000, 0, 21000, 15000),
    longArrayOf(18000, 12000, 15000, 21000, 0, 16000),
    longArrayOf(16000, 19000, 17000, 15000, 16000, 0)
)
private data class DeliveryMission(val title: String, val origin: Int, val destination: Int, val good: Int, val amount: Int, val reward: Long)
private data class Npc(val name: String, val city: Int, val greeting: String, val story: String, val reward: Long)
private val npcs = listOf(
    Npc("မေသဇင်", 0, "မင်္ဂလာပါ။ ရန်ကုန်ဈေးကွက်မှာ ယုံကြည်စိတ်ချရတဲ့ ကုန်သည်တစ်ယောက် ဖြစ်လာဖို့ ကြိုးစားနေပါတယ်။", "ပထမဆုံးအနေနဲ့ ဆန် ၂ အိတ်ကို ဝယ်ပြီး မန္တလေးကို ပို့ဆောင်ပေးနိုင်မလား။", 15000L),
    Npc("ကိုအောင်ခန့်", 1, "မန္တလေးက ကုန်စည်လမ်းကြောင်းတွေကို ကျွန်တော် ကောင်းကောင်းသိပါတယ်။", "ကုန်သွယ်မှုကို ဆက်လုပ်ပါ။ ဈေးနှုန်းနှိုင်းယှဉ်ပြီးမှ ရောင်းဝယ်တာ အကျိုးရှိပါတယ်။", 0L),
    Npc("ဒေါ်ခင်ရီ", 3, "ပုသိမ်ဒေသထွက် ပဲနဲ့ ဆန်တွေကို အရည်အသွေးကောင်းကောင်း ရှာပေးနိုင်ပါတယ်။", "ကုန်ပစ္စည်းကို အရင်းအနှီးနဲ့အတူ စာရင်းသေချာမှတ်ထားပါ။", 0L)
)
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
    var wallet by remember { mutableLongStateOf(SaveMigration.wallet(prefs.getLong("wallet", 500000L))) }
    var city by remember { mutableIntStateOf(SaveMigration.city(prefs.getInt("city", 0), hubs.size)) }
    val quantities = remember { mutableStateListOf<Int>().apply { goods.indices.forEach { add(SaveMigration.inventory(prefs.getInt("qty_$it", 0), prefs.getLong("basis_$it", 0L)).quantity) } } }
    val bases = remember { mutableStateListOf<Long>().apply { goods.indices.forEach { add(SaveMigration.inventory(prefs.getInt("qty_$it", 0), prefs.getLong("basis_$it", 0L)).costBasis) } } }
    var screen by remember { mutableStateOf("home") }
    var selectedSlot by remember { mutableIntStateOf(-1) }
    var characterName by remember { mutableStateOf("") }
    var startCity by remember { mutableIntStateOf(0) }
    var tradeQuantity by remember { mutableIntStateOf(1) }
    var dialogueRefresh by remember { mutableIntStateOf(0) }
    var status by remember { mutableStateOf("ကုန်သွယ်ခရီးကို စတင်ပါ။") }
    var pendingTravelCity by remember { mutableIntStateOf(-1) }
    var pendingCancelMission by remember { mutableStateOf(false) }
    var trades by remember { mutableIntStateOf(prefs.getInt("trades", 0).coerceAtLeast(0)) }
    var realized by remember { mutableLongStateOf(prefs.getLong("realized", 0L)) }
    var missionRewardsEarned by remember { mutableLongStateOf(prefs.getLong("mission_rewards_total", 0L).coerceAtLeast(0L)) }
    var metMayThazin by remember { mutableStateOf(prefs.getBoolean("npc_may_thazin_met", false)) }
    val npcTrust = remember { mutableStateListOf<Int>().apply { npcs.indices.forEach { add(prefs.getInt("npc_trust_$it", 0).coerceIn(0, 100)) } } }
    var activeMission by remember { mutableIntStateOf(prefs.getInt("active_mission", -1).coerceIn(-1, missions.lastIndex)) }
    val completedMissions = remember { mutableStateListOf<Boolean>().apply { missions.indices.forEach { add(prefs.getBoolean("mission_done_$it", false)) } } }
    val missionCompletedAt = remember { mutableStateListOf<String>().apply { missions.indices.forEach { add(prefs.getString("mission_done_at_$it", "") ?: "") } } }

    fun slotKey(key: String) = "slot_" + selectedSlot + "_" + key
    fun persist() {
        if (selectedSlot !in 0..2) return
        val edit = prefs.edit().putInt(slotKey("save_version"), SaveMigration.CURRENT_VERSION)
            .putLong(slotKey("wallet"), wallet).putInt(slotKey("city"), city).putInt("slot_" + selectedSlot + "_city", city)
            .putInt(slotKey("trades"), trades).putLong(slotKey("realized"), realized).putLong(slotKey("mission_rewards_total"), missionRewardsEarned)
            .putInt(slotKey("active_mission"), activeMission).putBoolean(slotKey("npc_may_thazin_met"), metMayThazin)
        goods.indices.forEach { edit.putInt(slotKey("qty_" + it), quantities[it]).putLong(slotKey("basis_" + it), bases[it]) }
        npcs.indices.forEach { edit.putInt(slotKey("npc_trust_" + it), npcTrust[it]) }
        missions.indices.forEach { edit.putBoolean(slotKey("mission_done_" + it), completedMissions[it]) }
        missions.indices.forEach { edit.putString(slotKey("mission_done_at_" + it), missionCompletedAt[it]) }
        edit.apply()
    }
    fun loadSlot(slot: Int) {
        if (slot !in 0..2) return
        selectedSlot = slot
        fun key(k: String) = "slot_" + slot + "_" + k
        wallet = SaveMigration.wallet(prefs.getLong(key("wallet"), 500000L))
        city = SaveMigration.city(prefs.getInt(key("city"), prefs.getInt("slot_" + slot + "_city", 0)), hubs.size)
        trades = prefs.getInt(key("trades"), 0).coerceAtLeast(0)
        realized = prefs.getLong(key("realized"), 0L)
        missionRewardsEarned = prefs.getLong(key("mission_rewards_total"), 0L).coerceAtLeast(0L)
        metMayThazin = prefs.getBoolean(key("npc_may_thazin_met"), false)
        activeMission = prefs.getInt(key("active_mission"), -1).coerceIn(-1, missions.lastIndex)
        goods.indices.forEach { i ->
            val item = SaveMigration.inventory(prefs.getInt(key("qty_" + i), 0), prefs.getLong(key("basis_" + i), 0L))
            quantities[i] = item.quantity; bases[i] = item.costBasis
        }
        npcs.indices.forEach { npcTrust[it] = prefs.getInt(key("npc_trust_" + it), 0).coerceIn(0,100) }
        missions.indices.forEach { completedMissions[it] = prefs.getBoolean(key("mission_done_" + it), false) }
        missions.indices.forEach { missionCompletedAt[it] = prefs.getString(key("mission_done_at_" + it), "") ?: "" }
        dialogueRefresh++
    }
    fun resetSlot(slot: Int, initialCity: Int) {
        loadSlot(slot)
        val topicPrefix = "slot_" + slot + "_npc_topic_"
        prefs.all.keys.filter { it.startsWith(topicPrefix) }.forEach { prefs.edit().remove(it).apply() }
        dialogueRefresh++
        wallet = 500000L; city = initialCity; trades = 0; realized = 0L; missionRewardsEarned = 0L
        metMayThazin = false; activeMission = -1
        goods.indices.forEach { quantities[it] = 0; bases[it] = 0L }
        npcs.indices.forEach { npcTrust[it] = 0 }
        missions.indices.forEach { completedMissions[it] = false }
        missions.indices.forEach { missionCompletedAt[it] = "" }
        prefs.edit().putString("slot_" + slot + "_name", characterName.trim()).putInt("slot_" + slot + "_city", initialCity).apply()
        persist()
    }
    fun buy(i: Int) {
        val unitPrice = price(i, city)
        val units = TradingMath.purchaseUnits(tradeQuantity, quantities[i], 1_000_000)
        if (units <= 0) { status = "ကုန်ပစ္စည်းအများဆုံး ပမာဏသို့ ရောက်နေပါပြီ။"; return }
        if (unitPrice > Long.MAX_VALUE / units.toLong()) { status = "ဝယ်ယူမှုတန်ဖိုး ကန့်သတ်ချက် ကျော်လွန်နေပါသည်။"; return }
        val totalCost = unitPrice * units.toLong()
        if (wallet < totalCost) { status = "ငွေမလုံလောက်ပါ။"; return }
        val newCost = bases[i] + totalCost
        if (newCost < bases[i] || newCost > 1_000_000_000L) { status = "ကုန်ကျစရိတ်ကန့်သတ်ချက် ကျော်လွန်နေပါသည်။"; return }
        wallet -= totalCost
        quantities[i] += units
        bases[i] = newCost
        trades += 1
        status = "${goods[i]} $units ခု ဝယ်ယူပြီး — ${fmt(totalCost)}"
        persist()
    }
    fun acceptMission(index: Int) {
        if (index !in missions.indices || completedMissions[index]) return
        if (!ProgressionRules.isMissionUnlocked(index, metMayThazin, completedMissions.toList())) {
            status = if (index == 0) "မေသဇင်နှင့် အရင်ဆုံး တွေ့ဆုံပါ။" else "ယခင်တာဝန်ကို အရင်ပြီးမြောက်အောင် လုပ်ဆောင်ပါ။"
            return
        }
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
        val allocatedCost = TradingMath.allocateCostBasis(bases[i], quantities[i], mission.amount)
        quantities[i] -= mission.amount
        bases[i] = (bases[i] - allocatedCost).coerceAtLeast(0L)
        wallet = TradingMath.safeAdd(wallet, mission.reward)
        missionRewardsEarned = TradingMath.safeAdd(missionRewardsEarned, mission.reward)
        realized = TradingMath.safeAdd(realized, mission.reward - allocatedCost)
        completedMissions[activeMission] = true
        missionCompletedAt[activeMission] = java.text.SimpleDateFormat("yyyy-MM-dd HH:mm", java.util.Locale.getDefault()).format(java.util.Date())
        val finished = mission.title
        activeMission = -1
        trades += 1
        status = "တာဝန်ပြီးမြောက်ပါပြီ — $finished · ဆုကြေး ${fmt(mission.reward)}"
        persist()
    }
    fun sell(i: Int) {
        if (quantities[i] <= 0) { status = "ရောင်းရန် ကုန်ပစ္စည်းမရှိပါ။"; return }
        val units = tradeQuantity.coerceAtMost(quantities[i])
        val unitPrice = price(i, city)
        if (unitPrice > Long.MAX_VALUE / units.toLong()) { status = "ရောင်းချမှုတန်ဖိုး ကန့်သတ်ချက် ကျော်လွန်နေပါသည်။"; return }
        val proceeds = unitPrice * units.toLong()
        val allocatedCost = TradingMath.allocateCostBasis(bases[i], quantities[i], units)
        val profit = TradingMath.realizedProfit(proceeds, allocatedCost)
        wallet = TradingMath.safeAdd(wallet, proceeds)
        bases[i] = (bases[i] - allocatedCost).coerceAtLeast(0L)
        quantities[i] -= units
        realized = TradingMath.safeAdd(realized, profit)
        trades += 1
        status = "${goods[i]} $units ခု ရောင်းပြီး — ${fmt(proceeds)}၊ အမြတ်/အရှုံး ${fmt(profit)}"
        persist()
    }

    MaterialTheme(colorScheme = darkColorScheme(primary=Color(0xFFFFC857), background=Color(0xFF101820), surface=Color(0xFF182632))) {
        Column(Modifier.fillMaxSize().background(Color(0xFF101820)).verticalScroll(rememberScrollState()).padding(12.dp)) {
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
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement=Arrangement.spacedBy(5.dp)) {
                listOf("map" to "မြို့များ", "cityhub" to "လက်ရှိမြို့", "market" to "ဈေးကွက်", "bag" to "ကုန်စာရင်း", "missions" to "တာဝန်များ", "npc" to "ဇာတ်ကောင်").forEach { (key,label) ->
                    Button(onClick={screen=key}, contentPadding=PaddingValues(horizontal=12.dp)) { Text(label,fontSize=12.sp) }
                }
            }
            Spacer(Modifier.height(8.dp))
            when(screen) {
                "home" -> { GoldenHome(onNewGame={screen="slots"}, onContinue={screen="slots"}, onSettings={screen="settings"}, onAchievements={screen="missions"}, onHelp={screen="help"}, onExit={status="ဂိမ်းမှထွက်ရန် Android Back ကို အသုံးပြုပါ။"}) }
                "slots" -> {
                    Text("ဂိမ်းသိမ်းဆည်းရာ Slot ရွေးပါ",color=Color(0xFFFFC857),fontSize=20.sp,fontWeight=FontWeight.Bold)
                    (0..2).forEach { slot ->
                        val savedName=prefs.getString("slot_${slot}_name","") ?: ""
                        val savedCity=prefs.getInt("slot_${slot}_city",0).coerceIn(0,hubs.lastIndex)
                        Card(Modifier.fillMaxWidth().padding(vertical=5.dp),colors=CardDefaults.cardColors(containerColor=Color(0xFF233746))) {
                            Column(Modifier.padding(12.dp)) {
                                Text("Slot ${slot+1}",color=Color(0xFFFFC857),fontWeight=FontWeight.Bold)
                                Text(if(savedName.isBlank()) "အသစ် · Empty Slot" else "ဇာတ်ကောင်: $savedName · ${hubs[savedCity]}",color=Color.White)
                                Button(onClick={selectedSlot=slot;characterName=savedName;startCity=savedCity.coerceIn(0,hubs.lastIndex);screen="profile"},modifier=Modifier.fillMaxWidth()){Text(if(savedName.isBlank()) "Slot အသစ်စတင်မည်" else "Slot ကိုရွေးမည်")}
                                if(savedName.isNotBlank()) Button(onClick={
                                    val prefix="slot_"+slot+"_"
                                    prefs.all.keys.filter { it.startsWith(prefix) }.forEach { prefs.edit().remove(it).apply() }
                                    status="Slot "+(slot+1)+" ကို ရှင်းလင်းပြီးပါပြီ။"
                                },modifier=Modifier.fillMaxWidth(),colors=ButtonDefaults.buttonColors(containerColor=Color(0xFF8B3434))){Text("Slot ကို ဖျက်မည်")}
                            }
                        }
                    }
                    Button(onClick={screen="home"},modifier=Modifier.fillMaxWidth()){Text("ပင်မ Menu သို့ပြန်")}
                }
                "profile" -> {
                    Text("Character Profile",color=Color(0xFFFFC857),fontSize=20.sp,fontWeight=FontWeight.Bold)
                    Text("Slot ${selectedSlot+1} · ဇာတ်ကောင်အချက်အလက်",color=Color.White)
                    OutlinedTextField(value=characterName,onValueChange={characterName=it},label={Text("ဇာတ်ကောင်အမည်")},modifier=Modifier.fillMaxWidth(),singleLine=true)
                    Text("စတင်မည့်မြို့ရွေးပါ",color=Color.White)
                    hubs.forEachIndexed { index,hub ->
                        Row(Modifier.fillMaxWidth(),verticalAlignment=Alignment.CenterVertically) {
                            RadioButton(selected=startCity==index,onClick={startCity=index})
                            Text(hub,color=Color.White)
                        }
                    }
                    Button(onClick={
                        if(selectedSlot>=0 && characterName.trim().isNotEmpty()){
                            val savedName=prefs.getString("slot_${selectedSlot}_name","") ?: ""
                            if(savedName.isNotBlank()) {
                                characterName=savedName; startCity=prefs.getInt("slot_${selectedSlot}_city",0)
                                loadSlot(selectedSlot)
                                screen="cityhub"; status="${savedName} · သိမ်းထားသော Slot ကို ဖွင့်ပါ။"
                            } else {
                                prefs.edit().putString("slot_${selectedSlot}_name",characterName.trim()).putInt("slot_${selectedSlot}_city",startCity).apply()
                                resetSlot(selectedSlot,startCity);screen="cityhub";status="${characterName.trim()} · ${hubs[startCity]} မှ ခရီးစတင်ပါပြီ။"
                            }
                        } else status="ဇာတ်ကောင်အမည် ဖြည့်ပါ။"
                    },modifier=Modifier.fillMaxWidth()){Text(if(selectedSlot>=0 && (prefs.getString("slot_${selectedSlot}_name","") ?: "").isNotBlank()) "သိမ်းထားသော Game ကို ဖွင့်မည်" else "Profile အတည်ပြုပြီး ဂိမ်းစတင်")}
                    Button(onClick={screen="slots"},modifier=Modifier.fillMaxWidth()){Text("Slot များသို့ပြန်")}
                }
                "cityhub" -> {
                    Text("${hubs[city]} မြို့",color=Color(0xFFFFC857),fontSize=22.sp,fontWeight=FontWeight.Bold)
                    Text("မြို့အတွင်း လမ်းလျှောက်ရန်မလိုပါ။ အောက်ပါနေရာများကို Menu မှတိုက်ရိုက်ဝင်နိုင်ပါသည်။",color=Color.White)
                    listOf("map" to "အခြားမြို့သို့ ခရီးသွားရန်","market" to "ကုန်ပစ္စည်း ဝယ်ယူရန်","bag" to "ကုန်စာရင်း / ရောင်းချရန်","npc" to "မြို့ခံများနှင့် ဆွေးနွေးရန်","missions" to "ပို့ဆောင်ရေးတာဝန်များ").forEach { (target,label) ->
                        Button(onClick={screen=target},modifier=Modifier.fillMaxWidth()){Text(label)}
                    }
                }

                "settings" -> { Column(verticalArrangement=Arrangement.spacedBy(12.dp)) { Text("ဂိမ်းဆက်တင်များ",color=Color(0xFFFFC857),fontSize=20.sp,fontWeight=FontWeight.Bold); Text("GOLDEN ROUTES ကို Landscape အနေဖြင့် ကစားရန် ပြင်ဆင်ထားသည်။ Save data သည် ဖုန်းအတွင်း သိမ်းဆည်းထားသည်။",color=Color.White); Button(onClick={screen="home"},modifier=Modifier.fillMaxWidth()){Text("ပင်မ Menu သို့ ပြန်") } } }
                "help" -> { Column(verticalArrangement=Arrangement.spacedBy(12.dp)) { Text("ကစားနည်း",color=Color(0xFFFFC857),fontSize=20.sp,fontWeight=FontWeight.Bold); Text("မြို့များမှ ကုန်ဝယ်ပါ။ Map တွင် အခြားမြို့ကို ရွေး၍ ခရီးစရိတ်ပေးပြီး သွားပါ။ ကုန်စာရင်းတွင် ရောင်းပါ။ NPC နှင့် Missions မှ ပို့ဆောင်ရေးတာဝန်များကို လုပ်ဆောင်နိုင်သည်။",color=Color.White); Button(onClick={screen="home"},modifier=Modifier.fillMaxWidth()){Text("ပင်မ Menu သို့ ပြန်") } } }
                "map" -> {
                    NativeMap(city, onCity={ dest ->
                        if(dest==city) status="ဒီမြို့မှာ ရှိနေပြီးသားပါ။"
                        else pendingTravelCity=dest
                    })
                    Text(status,color=Color.White, modifier=Modifier.padding(8.dp))
                }
                "missions" -> {
                    Text("ပို့ဆောင်ရေးတာဝန်များ", color=Color.White, fontSize=19.sp, fontWeight=FontWeight.Bold)
                    Text("တာဝန်လက်ခံရန် စတင်မြို့တွင် ရှိရမည်။ လိုအပ်သောကုန်ပစ္စည်းကို ယူဆောင်ပြီး ပန်းတိုင်မြို့သို့ ရောက်မှ ပို့ဆောင်နိုင်သည်။", color=Color.LightGray, fontSize=12.sp)
                    Card(Modifier.fillMaxWidth().padding(vertical=6.dp), colors=CardDefaults.cardColors(containerColor=Color(0xFF233746))) {
                        Column(Modifier.padding(12.dp)) {
                            Text("တာဝန်မှတ်တမ်း အကျဉ်း", color=Color(0xFFFFC857), fontWeight=FontWeight.Bold)
                            Text("ပြီးမြောက်ထားသော တာဝန်: ${completedMissions.count { it }} / ${missions.size}", color=Color.White)
                            Text("စုစုပေါင်း တာဝန်ဆုကြေး: ${fmt(missionRewardsEarned)}", color=Color(0xFF9BD6A8))
                            val currentMissionLabel = if (activeMission in missions.indices) missions[activeMission].title else "မရှိ"
                            Text("လက်ရှိတာဝန်: $currentMissionLabel", color=Color.LightGray, fontSize=12.sp)
                            val completedCount = completedMissions.count { it }
                            val traderRank = when { completedCount >= 3 -> "ကုန်သွယ်ရေး မဟာသူဌေး"; completedCount >= 2 -> "အဆင့်မြင့် ကုန်သည်"; completedCount >= 1 -> "ကုန်သည်"; trades >= 10 -> "အတွေ့အကြုံရှိ ကုန်သည်"; else -> "အစပြု ကုန်သည်" }
                            Text("ကုန်သည်အဆင့်: $traderRank", color=Color(0xFFFFC857), fontWeight=FontWeight.Bold)
                            val rankProgress = if (completedCount >= 3) 1f else completedCount.toFloat() / 3f
                            Text("အဆင့်တိုးရန် ပို့ဆောင်ရေးတာဝန် ${completedCount}/3 ပြီးမြောက်ရန် လိုအပ်သည်", color=Color.LightGray, fontSize=11.sp)
                            LinearProgressIndicator(progress = { rankProgress.coerceIn(0f, 1f) }, modifier = Modifier.fillMaxWidth(), color = Color(0xFFFFC857))
                            Text(if (completedCount >= 3) "အမြင့်ဆုံး Mission Rank ရရှိထားပါပြီ။" else "နောက်တစ်ဆင့်အတွက် ${3 - completedCount} တာဝန်ကျန်ပါသည်။", color=Color(0xFF9BD6A8), fontSize=11.sp)
                        }
                    }
                    if (activeMission in missions.indices) {
                        val m = missions[activeMission]
                        Card(Modifier.fillMaxWidth().padding(vertical=6.dp), colors=CardDefaults.cardColors(containerColor=Color(0xFF315044))) {
                            Column(Modifier.padding(12.dp)) {
                                Text("လက်ရှိတာဝန်", color=Color(0xFFFFC857), fontWeight=FontWeight.Bold)
                                Text(m.title, color=Color.White)
                                Text("လိုအပ်ချက်: ${goods[m.good]} ${m.amount} ခု · ဆုကြေး ${fmt(m.reward)}", color=Color.White)
                                Text("လက်ရှိမြို့: ${hubs[city]} · ပန်းတိုင်: ${hubs[m.destination]}", color=Color.LightGray, fontSize=12.sp)
                                Row(verticalAlignment=Alignment.CenterVertically) {
                                    Text("ကုန်ပစ္စည်း", color=Color.White, modifier=Modifier.weight(1f))
                                    Text("${goods[m.good]} ${quantities[m.good]}/${m.amount} ခု", color=if(quantities[m.good]>=m.amount) Color(0xFF9BD6A8) else Color(0xFFFFC857))
                                }
                                LinearProgressIndicator(
                                    progress = { (quantities[m.good].toFloat()/m.amount.toFloat()).coerceIn(0f,1f) },
                                    modifier=Modifier.fillMaxWidth(),
                                    color=Color(0xFF9BD6A8)
                                )
                                Text(if(city==m.destination) "ပန်းတိုင်မြို့သို့ ရောက်ရှိနေပါပြီ" else "${hubs[m.destination]} သို့ ခရီးသွားရန် လိုအပ်ပါသည်", color=if(city==m.destination) Color(0xFF9BD6A8) else Color.LightGray, fontSize=12.sp)
                                Button(onClick={deliverMission()}, enabled=city==m.destination && quantities[m.good]>=m.amount, modifier=Modifier.fillMaxWidth()) { Text("ပစ္စည်းပို့ဆောင်ပြီး တာဝန်ပြီးမြောက်စေမည်") }
                                OutlinedButton(onClick={pendingCancelMission=true}, modifier=Modifier.fillMaxWidth()) { Text("တာဝန်ကို ဖျက်သိမ်းမည်") }
                            }
                        }
                    } else {
                        missions.forEachIndexed { index, m ->
                            Card(Modifier.fillMaxWidth().padding(vertical=4.dp), colors=CardDefaults.cardColors(containerColor=Color(0xFF233746))) {
                                Column(Modifier.padding(12.dp)) {
                                    Text(m.title, color=Color.White, fontWeight=FontWeight.Bold)
                                    Text("${hubs[m.origin]} → ${hubs[m.destination]}", color=Color(0xFFFFC857))
                                    Text("လိုအပ်ချက်: ${goods[m.good]} ${m.amount} ခု · ဆုကြေး ${fmt(m.reward)}", color=Color.LightGray, fontSize=12.sp)
                                    when {
                                        completedMissions[index] -> Column { Text("ပြီးမြောက်ပြီး", color=Color(0xFF9BD6A8)); if (missionCompletedAt[index].isNotBlank()) Text("ပြီးမြောက်သည့်နေ့: ${missionCompletedAt[index]}", color=Color.LightGray, fontSize=11.sp); Text("ဆုကြေး: ${fmt(m.reward)}", color=Color(0xFFFFC857), fontSize=11.sp) }
                                        !ProgressionRules.isMissionUnlocked(index, metMayThazin, completedMissions.toList()) -> Text(
                                            if (index == 0) "မေသဇင်နှင့် တွေ့ဆုံပြီးမှ ဖွင့်လှစ်မည်" else "ယခင်တာဝန်ပြီးမြောက်မှ ဖွင့်လှစ်မည်",
                                            color=Color.LightGray, fontSize=12.sp
                                        )
                                        else -> Button(onClick={acceptMission(index)}, enabled=activeMission == -1 && city == m.origin, modifier=Modifier.fillMaxWidth()) {
                                            Text(if (activeMission != -1) "လက်ရှိတာဝန်ကို အရင်ပြီးပါ" else if (city == m.origin) "တာဝန်လက်ခံမည်" else "${hubs[m.origin]} သို့ သွားပါ")
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
                "npc" -> {
                    Text("မြို့ခံဇာတ်ကောင်များ", color=Color.White, fontSize=19.sp, fontWeight=FontWeight.Bold)
                    Text("ဇာတ်ကောင်နှင့် စကားပြောရန် ၎င်းတို့ရှိနေသောမြို့သို့ သွားပါ။", color=Color.LightGray, fontSize=12.sp)
                    npcs.forEachIndexed { index, npc ->
                        Card(Modifier.fillMaxWidth().padding(vertical=5.dp), colors=CardDefaults.cardColors(containerColor=Color(0xFF233746))) {
                            Column(Modifier.padding(12.dp)) {
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(196.dp)
                                        .background(
                                            Color(0xFF30495A),
                                            RoundedCornerShape(14.dp)
                                        ),
                                    contentAlignment = Alignment.Center
                                ) {
                                    CharacterPortrait(
                                        characterIndex = index,
                                        modifier = Modifier
                                            .width(150.dp)
                                            .height(184.dp)
                                    )
                                }
                                Text("${npc.name} · ${hubs[npc.city]}", color=Color(0xFFFFC857), fontWeight=FontWeight.Bold)
                                Text(if (index == 0 && metMayThazin) "ပြန်လည်တွေ့ဆုံပါတယ်။ ဆန်ပို့ဆောင်ရေးတာဝန်ကို တာဝန်များစာမျက်နှာမှာ ဆက်လုပ်နိုင်ပါတယ်။" else npc.greeting, color=Color.White)
                                Text("ယုံကြည်မှု: ${npcTrust[index]}/100", color=Color(0xFF9BD6A8), fontSize=11.sp)
                                val completedTopics = remember(index, dialogueRefresh) {
                                    npcs[index].let { npc ->
                                        listOf("market", "delivery", "prices", "route", "local_goods", "ledger")
                                            .filter { prefs.getBoolean("slot_${selectedSlot}_npc_topic_${index}_$it", false) }.toSet()
                                    }
                                }
                                val availableChoices = DialogueRules.choices(index, npcTrust[index], completedTopics)
                                if (availableChoices.isEmpty()) {
                                    Text("ဒီဇာတ်ကောင်နဲ့ ဆွေးနွေးစရာ အကြောင်းအရာအားလုံး ပြီးဆုံးပါပြီ။", color = Color.LightGray, fontSize = 12.sp)
                                }
                                availableChoices.forEach { choice ->
                                    OutlinedButton(
                                        onClick = {
                                            if (city != npc.city) {
                                                status = "${npc.name} နဲ့ တွေ့ဖို့ ${hubs[npc.city]} ကို သွားပါ။"
                                            } else {
                                                if (index == 0) metMayThazin = true
                                                npcTrust[index] = (npcTrust[index] + choice.trustChange).coerceIn(0, 100)
                                                prefs.edit().putBoolean("slot_${selectedSlot}_npc_topic_${index}_${choice.id}", true).apply()
                                                dialogueRefresh += 1
                                                status = "${npc.name}: ${choice.reply}"
                                                persist()
                                                screen = "npc"
                                            }
                                        },
                                        enabled = city == npc.city,
                                        modifier = Modifier.fillMaxWidth()
                                    ) { Text(choice.label, color = Color.White) }
                                }
                            }
                        }
                    }
                    Text(status, color=Color(0xFFB8D8C0), modifier=Modifier.padding(8.dp))
                }
                "market" -> {
                    Text("ကုန်ပစ္စည်း ဝယ်ယူခြင်း", color=Color.White, fontSize=18.sp)
                    Text("မြို့အလိုက်ဈေးနှိုင်းယှဉ်ပြီး အမြတ်ရနိုင်မည့် လမ်းကြောင်းကို ရွေးပါ။", color=Color.LightGray, fontSize=12.sp)
                    Card(Modifier.fillMaxWidth().padding(vertical=6.dp), colors=CardDefaults.cardColors(containerColor=Color(0xFF233746))) {
                        Column(Modifier.padding(12.dp)) {
                            Text("ဈေးကွက်အခွင့်အလမ်း", color=Color(0xFFFFC857), fontWeight=FontWeight.Bold)
                            goods.forEachIndexed { i, item ->
                                val cheapest = hubs.indices.minByOrNull { price(i, it) } ?: city
                                val highest = hubs.indices.maxByOrNull { price(i, it) } ?: city
                                val spread = (price(i, highest) - price(i, cheapest)).coerceAtLeast(0L)
                                Text("\${item} · အနိမ့်ဆုံး: \${hubs[cheapest]} (\${fmt(price(i, cheapest))}) · အမြင့်ဆုံး: \${hubs[highest]} (\${fmt(price(i, highest))}) · ကွာဟချက် \${fmt(spread)}", color=Color.White, fontSize=11.sp)
                            }
                            Text("ခရီးစရိတ်နုတ်ပြီး အကောင်းဆုံး လမ်းကြောင်း (တစ်ခုစာ)", color=Color(0xFF9BD6A8), fontWeight=FontWeight.Bold, fontSize=12.sp)
                            goods.forEachIndexed { i, item ->
                                var bestNet = Long.MIN_VALUE
                                var bestBuy = city
                                var bestSell = city
                                var bestFare = 0L
                                hubs.indices.forEach { buyCity ->
                                    hubs.indices.forEach { sellCity ->
                                        if (buyCity != sellCity) {
                                            val totalFare = travelFares[city][buyCity].toLong() + travelFares[buyCity][sellCity].toLong()
                                            val grossPerUnit = price(i, sellCity) - price(i, buyCity)
                                            val grossTotal = grossPerUnit * tradeQuantity.toLong()
                                            val net = grossTotal - totalFare
                                            if (net > bestNet) {
                                                bestNet = net; bestBuy = buyCity; bestSell = sellCity; bestFare = totalFare
                                            }
                                        }
                                    }
                                }
                                Text("${item}: ${tradeQuantity} ခု · ${hubs[bestBuy]} မှ ဝယ် → ${hubs[bestSell]} မှ ရောင်း · ခရီးစရိတ် ${fmt(bestFare)} · ခရီးစရိတ်နုတ်ပြီး စုစုပေါင်း ခန့်မှန်းအမြတ် ${fmt(bestNet)}", color=if(bestNet>0L) Color(0xFF9BD6A8) else Color(0xFFFF8A80), fontSize=11.sp)
                            }
                            Text("ခန့်မှန်းတွက်ချက်မှုသာဖြစ်ပြီး ဝယ်ရန်အရင်းအနှီး၊ လက်ရှိ inventory၊ ခရီးစရိတ်နှင့် အခြားကုန်ကျစရိတ်များကို သီးခြားစစ်ဆေးပါ။", color=Color.LightGray, fontSize=10.sp)
                        }
                    }
                    TradeQuantityPicker(tradeQuantity, onChange={ tradeQuantity = it })
                    Column {
                        goods.forEachIndexed { i,item ->
                            val p=price(i,city)
                            val buyUnits = TradingMath.purchaseUnits(tradeQuantity, quantities[i], 1_000_000)
                            Card(Modifier.fillMaxWidth().padding(vertical=4.dp),colors=CardDefaults.cardColors(containerColor=Color(0xFF233746))) {
                                Row(Modifier.padding(10.dp),verticalAlignment=Alignment.CenterVertically) {
                                    Column(Modifier.weight(1f)){ Text(item,color=Color.White,fontWeight=FontWeight.Bold); Text(fmt(p),color=Color(0xFFFFC857)); Text("ပိုင်ဆိုင်မှု: ${quantities[i]} ခု",color=Color.LightGray,fontSize=11.sp) }
                                    Button(onClick={buy(i)},enabled=buyUnits > 0 && wallet >= p * buyUnits.toLong()){
                                        Text(if (buyUnits == 0) "ပမာဏပြည့်" else "$buyUnits ခု ဝယ်")
                                    }
                                }
                            }
                        }
                    }
                }
                else -> {
                    Text("ကုန်စာရင်း / ရောင်းချခြင်း",color=Color.White,fontSize=20.sp)
                    val inventoryCost = bases.fold(0L, TradingMath::safeAdd)
                    val inventoryValue = goods.indices.fold(0L) { total, i ->
                        TradingMath.safeAdd(total, price(i, city) * quantities[i].toLong())
                    }
                    val unrealized = TradingMath.realizedProfit(inventoryValue, inventoryCost)
                    Card(
                        Modifier.fillMaxWidth().padding(vertical = 6.dp),
                        colors = CardDefaults.cardColors(containerColor = Color(0xFF233746))
                    ) {
                        Column(Modifier.padding(12.dp)) {
                            Text("ကုန်စာရင်း စုစုပေါင်းတန်ဖိုး", color = Color(0xFFFFC857), fontWeight = FontWeight.Bold)
                            Text("လက်ရှိဈေးဖြင့် တန်ဖိုး: ${fmt(inventoryValue)}", color = Color.White)
                            Text("ဝယ်ယူထားသည့် အရင်း: ${fmt(inventoryCost)}", color = Color.LightGray, fontSize = 12.sp)
                            Text(
                                "မရောင်းရသေးသော ခန့်မှန်း အမြတ်/အရှုံး: ${fmt(unrealized)}",
                                color = if (unrealized >= 0L) Color(0xFF9BD6A8) else Color(0xFFFF8A80),
                                fontWeight = FontWeight.Bold
                            )
                            Text("ဤတန်ဖိုးသည် ${hubs[city]} မြို့၏ လက်ရှိဈေးနှုန်းအပေါ် မူတည်သည်။", color = Color.LightGray, fontSize = 10.sp)
                        }
                    }
                    TradeQuantityPicker(tradeQuantity, onChange={ tradeQuantity = it })
                    Column {
                        goods.forEachIndexed { i,item ->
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
                                        Button(onClick={sell(i)}){Text("${tradeQuantity.coerceAtMost(quantities[i])} ခုရောင်း")}
                                    }
                                }
                            }
                        }
                        if (quantities.all { it == 0 }) Text("ကုန်ပစ္စည်း မရှိသေးပါ။ ဈေးကွက်မှ ဝယ်ယူပါ။",color=Color.White)
                    }
                }
            }
            if (pendingCancelMission && activeMission in missions.indices) {
                AlertDialog(
                    onDismissRequest = { pendingCancelMission = false },
                    title = { Text("တာဝန်ဖျက်သိမ်းရန်") },
                    text = { Text("လက်ရှိတာဝန်ကို ဖျက်သိမ်းမည်။ ယခုအထိ ရရှိထားသော ကုန်ပစ္စည်းများကို မထိခိုက်ပါ။ ဆုကြေးလည်း ရရှိမည်မဟုတ်ပါ။") },
                    confirmButton = {
                        TextButton(onClick = {
                            activeMission = -1
                            status = "တာဝန်ကို ဖျက်သိမ်းလိုက်ပါပြီ။ ကုန်ပစ္စည်းများ မပြောင်းလဲပါ။"
                            persist()
                            pendingCancelMission = false
                        }) { Text("ဖျက်သိမ်းမည်") }
                    },
                    dismissButton = {
                        TextButton(onClick = { pendingCancelMission = false }) { Text("မဖျက်တော့ပါ") }
                    }
                )
            }
            if (pendingTravelCity in hubs.indices) {
                val target = pendingTravelCity
                val fare = travelFares[city][target]
                AlertDialog(
                    onDismissRequest = { pendingTravelCity = -1 },
                    title = { Text("ခရီးသွားရန် အတည်ပြုပါ") },
                    text = { Text("${hubs[city]} မှ ${hubs[target]} သို့ သွားမည်။ ခရီးစရိတ် ${fmt(fare)} ဖြစ်ပါသည်။\\nလက်ကျန်ငွေ: ${fmt(wallet)}") },
                    confirmButton = {
                        TextButton(onClick = {
                            if (wallet >= fare) {
                                wallet -= fare
                                city = target
                                status = "${hubs[target]} သို့ ခရီးရောက်ပါပြီ။ ခရီးစရိတ် ${fmt(fare)}"
                                persist()
                            } else status = "ခရီးစရိတ် မလုံလောက်ပါ။"
                            pendingTravelCity = -1
                        }) { Text("ခရီးသွားမည်") }
                    },
                    dismissButton = {
                        TextButton(onClick = { pendingTravelCity = -1 }) { Text("မသွားတော့ပါ") }
                    }
                )
            }
            Spacer(Modifier.height(8.dp))
            Text(status,color=Color(0xFFB8D8C0),fontSize=12.sp)
        }
    }
}

@Composable
private fun TradeQuantityPicker(quantity: Int, onChange: (Int) -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth().padding(vertical = 6.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text("အရေအတွက်", color = Color.LightGray, fontSize = 12.sp)
        listOf(1, 5, 10).forEach { amount ->
            FilterChip(
                selected = quantity == amount,
                onClick = { onChange(amount) },
                label = { Text("$amount ခု") }
            )
        }
    }
}

@Composable
private fun NativeMap(current: Int, onCity:(Int)->Unit) {
    // Original, schematic Myanmar trading network map. All decorative scale values
    // use map height so the illustration stays proportional on wide landscape devices.
    val positions=listOf(
        Offset(.38f,.73f), // Yangon
        Offset(.54f,.27f), // Mandalay
        Offset(.43f,.45f), // Bagan
        Offset(.18f,.58f), // Pathein
        Offset(.78f,.47f), // Taunggyi
        Offset(.62f,.83f)  // Mawlamyine
    )
    Box(Modifier.fillMaxWidth().height(260.dp).background(Color(0xFF183542),RoundedCornerShape(18.dp))) {
        Canvas(Modifier.fillMaxSize()) {
            val h=size.height
            val pts=positions.map { Offset(it.x*size.width,it.y*h) }
            // Stylized map landforms inspired by classic trading-map games (original shapes).
            drawRect(Color(0xFF287EAA))
            fun land(points:List<Offset>,color:Color) {
                val path=Path().apply {
                    moveTo(points.first().x*size.width,points.first().y*h)
                    points.drop(1).forEach { lineTo(it.x*size.width,it.y*h) }
                    close()
                }
                drawPath(path,color)
                drawPath(path,Color(0xFFB6C78A),style=Stroke(width=h*.008f))
            }
            val landColor=Color(0xFF658B58)
            land(listOf(Offset(0f,0f),Offset(.48f,0f),Offset(.44f,.12f),Offset(.39f,.22f),Offset(.46f,.34f),Offset(.40f,.46f),Offset(.32f,.53f),Offset(.36f,.65f),Offset(.28f,.76f),Offset(.30f,.90f),Offset(.22f,1f),Offset(0f,1f)),landColor)
            land(listOf(Offset(.62f,0f),Offset(.84f,0f),Offset(.79f,.16f),Offset(.91f,.27f),Offset(.83f,.39f),Offset(.70f,.46f),Offset(.64f,.35f),Offset(.57f,.23f)),Color(0xFF76985D))
            land(listOf(Offset(.54f,.53f),Offset(.66f,.56f),Offset(.72f,.72f),Offset(.67f,.88f),Offset(.55f,1f),Offset(.49f,.86f),Offset(.50f,.68f)),Color(0xFF547D51))
            // Small island and river delta details.
            listOf(Offset(.86f,.67f),Offset(.92f,.73f),Offset(.76f,.85f),Offset(.47f,.88f)).forEach { p ->
                drawOval(Color(0xFF8BA96C),topLeft=Offset(p.x*size.width-h*.025f,p.y*h-h*.012f),size=androidx.compose.ui.geometry.Size(h*.05f,h*.024f))
            }
            val river=listOf(Offset(.31f,.06f),Offset(.29f,.20f),Offset(.36f,.32f),Offset(.30f,.43f),Offset(.35f,.57f),Offset(.32f,.70f),Offset(.38f,.86f),Offset(.35f,.99f))
            river.zipWithNext().forEach { pair -> drawLine(Color(0xFF46A6C5),Offset(pair.first.x*size.width,pair.first.y*h),Offset(pair.second.x*size.width,pair.second.y*h),strokeWidth=h*.018f) }
            // Trade route lines and nodes.
            val routes=listOf(0 to 1, 0 to 3, 0 to 5, 1 to 2, 1 to 4, 2 to 3, 2 to 4, 4 to 5)
            routes.forEach { (a,b) ->
                drawLine(Color(0xFF416B70),pts[a],pts[b],strokeWidth=h*.009f)
                drawLine(Color(0xFF9AB6A1),pts[a],pts[b],strokeWidth=h*.004f)
            }
            pts.forEachIndexed { i,p ->
                drawCircle(Color(0xFF183542),radius=h*.055f,center=p)
                drawCircle(if(i==current) Color(0xFFFFC857) else Color(0xFFB6D5C4),radius=h*.040f,center=p)
                drawCircle(Color(0xFF183542),radius=h*.015f,center=p)
                if(i==current) {
                    drawCircle(Color(0xFFFFE5A2),radius=h*.060f,center=p,style=Stroke(width=h*.008f))
                    drawLine(Color(0xFFFFC857),Offset(p.x,p.y-h*.065f),Offset(p.x,p.y-h*.105f),strokeWidth=h*.008f)
                    drawCircle(Color(0xFFFFC857),radius=h*.014f,center=Offset(p.x+h*.018f,p.y-h*.098f))
                }
            }
        }
        Column(Modifier.align(Alignment.BottomCenter).padding(horizontal=8.dp,vertical=6.dp)) {
            Text("လက်ရှိမြို့: ${hubs[current]} · ခရီးသွားရန် မြို့ရွေးပါ",color=Color.White,fontSize=12.sp)
            Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(3.dp)) {
                hubs.forEachIndexed { i,name ->
                    TextButton(onClick={onCity(i)},modifier=Modifier.weight(1f),contentPadding=PaddingValues(horizontal=1.dp)) { Text(name,fontSize=10.sp,color=Color.White) }
                }
            }
        }
    }
}
@Composable
private fun GoldenHome(onNewGame:()->Unit,onContinue:()->Unit,onSettings:()->Unit,onAchievements:()->Unit,onHelp:()->Unit,onExit:()->Unit) {
 Column(Modifier.fillMaxWidth().padding(vertical=4.dp),horizontalAlignment=Alignment.CenterHorizontally,verticalArrangement=Arrangement.spacedBy(8.dp)) {
  Canvas(Modifier.fillMaxWidth().height(260.dp).background(Color(0xFF17364A),RoundedCornerShape(20.dp))) {
   val w=size.width; val h=size.height
   drawRect(Color(0xFF346B91))
   drawCircle(Color(0xFFFFD78A),w*.12f,Offset(w*.80f,h*.18f))
   val clouds=listOf(Offset(.18f,.16f),Offset(.40f,.12f),Offset(.62f,.20f))
   clouds.forEach { cloud ->
    drawCircle(Color(0xFFEAF3F8),w*.045f,Offset(w*cloud.x,h*cloud.y))
    drawCircle(Color(0xFFEAF3F8),w*.06f,Offset(w*(cloud.x+.04f),h*(cloud.y+.02f)))
    drawCircle(Color(0xFFEAF3F8),w*.045f,Offset(w*(cloud.x+.08f),h*cloud.y))
   }
   val hills=listOf(Offset(-.1f,.64f),Offset(.28f,.52f),Offset(.56f,.63f),Offset(.9f,.48f),Offset(1.1f,.6f))
   val hillPath=Path().apply { moveTo(0f,h*.65f); hills.forEach { lineTo(w*it.x,h*it.y) }; lineTo(w,h);lineTo(0f,h);close() }
   drawPath(hillPath,Color(0xFF315E47))
   val riverPath=Path().apply { moveTo(w*.30f,h*.58f);lineTo(w*.43f,h*.68f);lineTo(w*.38f,h*.82f);lineTo(w*.55f,h);lineTo(w*.22f,h);lineTo(w*.27f,h*.83f);lineTo(w*.20f,h*.68f);close() }
   drawPath(riverPath,Color(0xFF3B91B0))
   for(i in 0..5) {
    val x=w*(.08f+i*.16f); val y=h*(.55f+(i%2)*.10f)
    drawRect(Color(0xFF9C613B),Offset(x,y),androidx.compose.ui.geometry.Size(w*.06f,h*.09f))
    drawRect(Color(0xFFFFD36A),Offset(x-w*.01f,y-h*.04f),androidx.compose.ui.geometry.Size(w*.08f,h*.035f))
    drawCircle(Color(0xFF2D6B46),w*.035f,Offset(x+w*.03f,y-h*.07f))
   }
   for(i in 0..2) {
    val x=w*(.16f+i*.31f); val base=h*.56f
    drawRect(Color(0xFFFFC857),Offset(x-w*.045f,base),androidx.compose.ui.geometry.Size(w*.09f,h*.07f))
    val pagoda=Path().apply { moveTo(x-w*.05f,base);lineTo(x,base-h*.17f);lineTo(x+w*.05f,base);close() }
    drawPath(pagoda,Color(0xFFFFD873))
    drawLine(Color(0xFFFFE7A7),Offset(x,base-h*.17f),Offset(x,base-h*.22f),strokeWidth=3f)
   }
   drawRect(Color(0xFF24140B),Offset(w*.04f,h*.04f),androidx.compose.ui.geometry.Size(w*.92f,h*.23f))
   drawRect(Color(0xFFB77B21),Offset(w*.045f,h*.045f),androidx.compose.ui.geometry.Size(w*.91f,h*.22f),style=Stroke(width=3f))
  }
  Text("GOLDEN ROUTES",color=Color(0xFFFFD36A),fontSize=28.sp,fontWeight=FontWeight.Black)
  Text("THE MYANMAR TRADING ADVENTURE",color=Color(0xFFFFE4A0),fontSize=12.sp,fontWeight=FontWeight.Bold)
  listOf("New Game","Continue","Game Settings","Achievements","Help & Guide","Exit").forEachIndexed { i,label ->
   val action=when(i){0->onNewGame;1->onContinue;2->onSettings;3->onAchievements;4->onHelp;else->onExit}
   Button(onClick=action,modifier=Modifier.fillMaxWidth(.86f).height(42.dp),colors=ButtonDefaults.buttonColors(containerColor=if(i==0) Color(0xFFFFC857) else Color(0xFF4B260F)),shape=RoundedCornerShape(12.dp),border=androidx.compose.foundation.BorderStroke(2.dp,Color(0xFFFFD56A))) {
    Text(label,color=if(i==0) Color(0xFF241508) else Color(0xFFFFF1D2),fontSize=16.sp,fontWeight=FontWeight.Bold)
   }
  }
  Text("Explore  •  Trade  •  Build  •  Become a Trading Empire",color=Color(0xFFFFE4A0),fontSize=11.sp,fontWeight=FontWeight.Bold)
 }
}
