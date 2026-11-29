package com.goldenroutes.nativeapp

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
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
import android.content.Context

private val hubs = listOf("ရန်ကုန်", "မန္တလေး", "ပုဂံ", "ပုသိမ်", "တောင်ကြီး", "မော်လမြိုင်")
private val prices = listOf("ဆန်", "လက်ဖက်", "ပဲ", "သစ်", "အထည်", "ဆား")
private fun fmt(v: Long) = "%,d ကျပ်".format(v)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { NativeGame(this) }
    }
}

@Composable
private fun NativeGame(context: Context) {
    val prefs = context.getSharedPreferences("golden_routes_native", Context.MODE_PRIVATE)
    var wallet by remember { mutableLongStateOf(prefs.getLong("wallet", 500000L)) }
    var city by remember { mutableIntStateOf(prefs.getInt("city", 0)) }
    var goods by remember { mutableStateOf(prices[0]) }
    var quantity by remember { mutableIntStateOf(1) }
    var inventory by remember { mutableStateOf(prefs.getString("inventory", "") ?: "") }
    var screen by remember { mutableStateOf("map") }
    var status by remember { mutableStateOf("ကုန်သွယ်ခရီးကို စတင်ပါ။") }
    fun persist() { prefs.edit().putLong("wallet", wallet).putInt("city", city).putString("inventory", inventory).apply() }
    MaterialTheme(colorScheme = darkColorScheme(primary=Color(0xFFFFC857), background=Color(0xFF101820), surface=Color(0xFF182632))) {
        Column(Modifier.fillMaxSize().background(Color(0xFF101820)).padding(16.dp)) {
            Text("GOLDEN ROUTES", color=Color(0xFFFFC857), fontSize=24.sp, fontWeight=FontWeight.Bold)
            Text("THE MYANMAR TRADING ADVENTURE", color=Color.LightGray, fontSize=11.sp)
            Spacer(Modifier.height(12.dp))
            Card(colors=CardDefaults.cardColors(containerColor=Color(0xFF233746)), modifier=Modifier.fillMaxWidth()) {
                Column(Modifier.padding(14.dp)) {
                    Text("ငွေလက်ကျန်", color=Color.LightGray)
                    Text(fmt(wallet), color=Color(0xFFFFC857), fontSize=24.sp, fontWeight=FontWeight.Bold)
                    Text("လက်ရှိမြို့ — ${hubs[city]}", color=Color.White)
                }
            }
            Spacer(Modifier.height(10.dp))
            Row(horizontalArrangement=Arrangement.spacedBy(6.dp)) {
                listOf("map" to "မြို့များ", "market" to "ဈေးကွက်", "bag" to "ကုန်စာရင်း").forEach { (key,label) ->
                    Button(onClick={screen=key}, modifier=Modifier.weight(1f)) { Text(label,fontSize=12.sp) }
                }
            }
            Spacer(Modifier.height(8.dp))
            when(screen) {
                "map" -> {
                    NativeMap(city, onCity={ dest ->
                        if(dest==city) status="ဒီမြို့မှာ ရှိနေပြီးသားပါ။"
                        else { val fare=5000L+ kotlin.math.abs(dest-city)*3000L
                            if(wallet>=fare) { wallet-=fare; city=dest; status="${hubs[dest]} သို့ ခရီးရောက်ပါပြီ။ ခရီးစရိတ် ${fmt(fare)}"; persist() }
                            else status="ခရီးစရိတ် မလုံလောက်ပါ။"
                        }
                    })
                    Text(status,color=Color.White, modifier=Modifier.padding(8.dp))
                }
                "market" -> {
                    Text("ကုန်ပစ္စည်း ဝယ်ယူခြင်း", color=Color.White, fontSize=18.sp)
                    prices.forEachIndexed { i,item ->
                        val p= (12000L + i*6500L + city*1800L)
                        Card(Modifier.fillMaxWidth().padding(vertical=4.dp),colors=CardDefaults.cardColors(containerColor=Color(0xFF233746))) {
                            Row(Modifier.padding(10.dp),verticalAlignment=Alignment.CenterVertically) {
                                Column(Modifier.weight(1f)){ Text(item,color=Color.White,fontWeight=FontWeight.Bold); Text(fmt(p),color=Color(0xFFFFC857)) }
                                Button(onClick={if(wallet>=p){wallet-=p; inventory += "$item ×1၊ "; status="$item ဝယ်ယူပြီး";persist()}else status="ငွေမလုံလောက်ပါ"},enabled=wallet>=p){Text("ဝယ်")}
                            }
                        }
                    }
                    Text(status,color=Color.White)
                }
                else -> {
                    Text("ကုန်စာရင်း",color=Color.White,fontSize=20.sp)
                    Text(if(inventory.isBlank()) "ကုန်ပစ္စည်း မရှိသေးပါ။" else inventory,color=Color.White)
                    Button(onClick={inventory="";persist()}){Text("စာရင်းရှင်း")}
                }
            }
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
                    TextButton(onClick={onCity(i)},modifier=Modifier.weight(1f)) { Text(name,fontSize=9.sp,color=Color.White) }
                }
            }
        }
    }
}
