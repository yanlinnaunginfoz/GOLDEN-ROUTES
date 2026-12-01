package com.goldenroutes.nativegame

import android.os.Bundle
import android.view.View
import android.graphics.BitmapFactory
import android.content.Context
import org.json.JSONObject
import androidx.compose.ui.platform.LocalContext
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.detectTransformGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.ui.draw.clip
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.*
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.*
import kotlinx.coroutines.delay
import kotlin.math.hypot

internal data class City(val name:String,val x:Float,val y:Float,val goods:String)
internal val cities = listOf(
 City("Yangon",.37f,.78f,"Port • Textiles"), City("Mandalay",.55f,.35f,"Silk • Handicrafts"),
 City("Bagan",.39f,.48f,"Lacquerware • Crafts"),
 City("Taunggyi",.73f,.47f,"Tea • Coffee"), City("Mawlamyine",.63f,.88f,"Seafood • Rubber"),
 City("Dawei",.55f,.94f,"Cashew • Fishery"), City("Sittwe",.15f,.51f,"Rice • Marine trade"),
 City("Inle",.77f,.55f,"Tomato • Handicrafts")
)
private fun slotStore(context:Context):SlotSnapshotStore {
 val prefs=context.getSharedPreferences("golden_routes_slots",Context.MODE_PRIVATE)
 return SlotSnapshotStore(
  readRaw={index->prefs.getString("slot_$index",null)},
  writeRaw={index,raw->prefs.edit().putString("slot_$index",raw).apply()}
 )
}
private fun readSlot(context:Context,index:Int):SlotSnapshot? {
 val raw=context.getSharedPreferences("golden_routes_slots",Context.MODE_PRIVATE)
  .getString("slot_$index",null) ?: return null
 return SlotSnapshotCodec.decode(raw) ?: runCatching {
  val j=JSONObject(raw)
  SlotSnapshot(j.getString("city"),j.getLong("cash"),j.getLong("deposit"),
   j.optInt("inventory",0),j.optBoolean("missionDone",false),
   j.optString("vehicle","ကား"),j.getLong("updated"))
 }.getOrNull()
}
private fun writeSlot(
 context:Context,index:Int,city:String,cash:Long,deposit:Long,inventory:Int,
 missionDone:Boolean,vehicle:String,inventoryItems:Map<String,Int>,
 missionProgress:Map<String,Int>,completedMissions:Set<String>
) {
 slotStore(context).save(index,SlotSnapshot(city,cash,deposit,inventory,missionDone,vehicle,
  System.currentTimeMillis(),inventoryItems,missionProgress,completedMissions))
}
@Composable private fun AssetArt(path:String, modifier:Modifier=Modifier, description:String="Game artwork", scale:ContentScale=ContentScale.Fit) {
 val context=LocalContext.current
 val bitmap=remember(path){runCatching{context.assets.open(path).use{BitmapFactory.decodeStream(it)?.asImageBitmap()}}.getOrNull()}
 if(bitmap!=null) Image(bitmap=bitmap,contentDescription=description,modifier=modifier,contentScale=scale)
}
private fun cityArtwork(city:String)=when(city){
 "Yangon"->"myanmar_game_assets_hd_all16/locations/01_yangon_port_shwedagon.webp"
 "Mandalay"->"myanmar_game_assets_hd_all16/locations/02_mandalay_palace.webp"
 "Bagan"->"myanmar_game_assets_hd_all16/locations/03_bagan_temples.webp"
 "Dawei"->"myanmar_game_assets_hd_all16/locations/04_coastal_lighthouse_port.webp"
 "Mawlamyine"->"myanmar_game_assets_hd_all16/locations/05_river_bridge_town.webp"
 "Taunggyi"->"myanmar_game_assets_hd_all16/locations/06_hillside_market_town.webp"
 "Inle"->"myanmar_game_assets_hd_all16/locations/07_riverside_trading_post.webp"
 "Sittwe"->"myanmar_game_assets_hd_all16/locations/08_pagoda_hill_village.webp"
 else->"myanmar_game_assets_hd_all16/locations/07_riverside_trading_post.webp"
}
private fun npcArtwork(speaker:String)=when {
 speaker.contains("မေ") -> "myanmar_game_assets_hd_all16/characters/09_woman_pink_traditional.webp"
 speaker.contains("သီရိ") || speaker.contains("စိုင်း") -> "myanmar_game_assets_hd_all16/characters/11_adventurer_woman_scarf.webp"
 speaker.contains("ဦး") -> "myanmar_game_assets_hd_all16/characters/12_elder_villager_man.webp"
 else -> "myanmar_game_assets_hd_all16/characters/10_merchant_scholar_man.webp"
}
class MainActivity:ComponentActivity(){
 override fun onCreate(savedInstanceState:Bundle?){super.onCreate(savedInstanceState)
 window.decorView.systemUiVisibility=View.SYSTEM_UI_FLAG_FULLSCREEN or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or View.SYSTEM_UI_FLAG_LAYOUT_STABLE or View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
 setContent { NativeGame() }}
}
@Composable private fun NativeGame(){
 var screen by remember { mutableStateOf("menu") }
 val context=LocalContext.current
 var activeSlot by remember { mutableIntStateOf(1) }
 var vehicle by remember { mutableStateOf("ကား") }
 var inventory by remember { mutableIntStateOf(0) }
 var missionDone by remember { mutableStateOf(false) }
 var inventoryItems by remember { mutableStateOf(mapOf<String,Int>()) }
 var missionProgress by remember { mutableStateOf(mapOf<String,Int>()) }
 var completedMissions by remember { mutableStateOf(setOf<String>()) }
 var selected by remember { mutableStateOf(cities[0]) }; var current by remember { mutableStateOf(cities[0]) }
 var cash by remember { mutableLongStateOf(500000L) }; var deposit by remember { mutableLongStateOf(0L) }
 var zoom by remember { mutableFloatStateOf(1f) }; var pan by remember { mutableStateOf(Offset.Zero) }
 var travelling by remember { mutableStateOf(false) }; var progress by remember { mutableFloatStateOf(0f) }
 fun restoreSlot(slot:SlotSnapshot) {
  // Legacy saves only had an aggregate count; restore it as rice to keep totals consistent.
  val restoredItems=if(slot.inventoryItems.isEmpty() && slot.inventory>0)
   mapOf("ဆန်" to slot.inventory) else slot.inventoryItems
  current=cities.firstOrNull{it.name==slot.city}?:cities[0]
  selected=current
  cash=slot.cash
  deposit=slot.deposit
  inventoryItems=restoredItems
  inventory=restoredItems.values.sum()
  missionDone=current.name in slot.completedMissions || slot.missionDone
  vehicle=slot.vehicle
  missionProgress=slot.missionProgress
  completedMissions=slot.completedMissions
 }
 LaunchedEffect(travelling){if(travelling){progress=0f;val frames=(travelDurationMillis(current,selected)/45L).toInt().coerceAtLeast(90);repeat(frames){progress=(it+1).toFloat()/frames;delay(45)};current=selected;missionDone=selected.name in completedMissions;travelling=false;progress=1f;screen="arrival"}}
 MaterialTheme(colorScheme=darkColorScheme(primary=Color(0xFFE2B85F),background=Color(0xFF102A31),surface=Color(0xFF2B1A10))){
 Box(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color(0xFF1B5964),Color(0xFF102A31))))){
 Column(Modifier.fillMaxSize().padding(12.dp)){
 Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.SpaceBetween,verticalAlignment=Alignment.CenterVertically){
 Text("GOLDEN ROUTES · MYANMAR TRADING ADVENTURE",color=Color(0xFFFFD879),fontWeight=FontWeight.Bold,fontSize=18.sp)
 Text("ငွေ "+cash+" ကျပ်  ·  ဘဏ် "+deposit+" ကျပ်",color=Color(0xFFFFE8B0),fontSize=14.sp)}
 Spacer(Modifier.height(8.dp))
 when(screen){
 "menu"->Column(Modifier.fillMaxSize(),verticalArrangement=Arrangement.Center,horizontalAlignment=Alignment.CenterHorizontally){
 Text("မြန်မာ့ကုန်သွယ်ရေးခရီးစဉ်",color=Color(0xFFFFD879),fontSize=30.sp,fontWeight=FontWeight.Bold)
 Text("Save Slots · ခရီးစဉ် ၃ ခု",color=Color(0xFFFFE8B0))
 Row(horizontalArrangement=Arrangement.spacedBy(10.dp)){(1..3).forEach{idx->
 val slot=readSlot(context,idx)
 Card(onClick={activeSlot=idx;if(slot==null){current=cities[0];selected=current;cash=500000L;deposit=0L;inventory=0;missionDone=false;vehicle="ကား";inventoryItems=emptyMap();missionProgress=emptyMap();completedMissions=emptySet()}else{restoreSlot(slot)};screen="map"},colors=CardDefaults.cardColors(containerColor=Color(0xFF50351F))){
 Column(Modifier.width(165.dp).padding(12.dp)){Text("SLOT $idx",color=Color(0xFFFFD879));Text(slot?.let{it.city+" · "+it.cash+" ကျပ်"}?:"အသစ်စတင်ရန်",color=Color.White)}
 }}}
 Button(onClick={val slot=(1..3).mapNotNull{idx->readSlot(context,idx)?.let{idx to it}}.maxByOrNull{it.second.updated};if(slot!=null){activeSlot=slot.first;restoreSlot(slot.second);screen="map"}}){Text("Continue")}
}
 "map"->Row(Modifier.fillMaxSize(),horizontalArrangement=Arrangement.spacedBy(12.dp)){
 Column(Modifier.weight(1f).fillMaxHeight()){
 Text("လက်တစ်ချောင်းဖြင့် မြေပုံရွှေ့ပါ · လက်နှစ်ချောင်းဖြင့် ချဲ့/ချုံ့ပါ",color=Color(0xFFFFE8B0),fontSize=12.sp)
 Canvas(Modifier.weight(1f).fillMaxWidth()
 .pointerInput(Unit){detectTransformGestures{_,delta,scale,_->zoom=(zoom*scale).coerceIn(.8f,2.8f);pan+=delta}}
 .pointerInput(zoom,pan){detectTapGestures{tap->
 val local=(tap-Offset(size.width/2f,size.height/2f)-pan)/zoom+Offset(size.width/2f,size.height/2f)
 cities.minByOrNull{hypot(local.x/size.width-it.x,local.y/size.height-it.y)}?.let{city->if(hypot(local.x/size.width-city.x,local.y/size.height-city.y)<.065f){selected=city;missionDone=city.name in completedMissions}}
 }}){withTransform({translate(pan.x,pan.y);scale(zoom,zoom,Offset(size.width/2,size.height/2))}){
 val w=size.width;val h=size.height
 drawRect(Color(0xFF26798B))
 val land=Path().apply{moveTo(w*.16f,h*.13f);lineTo(w*.43f,h*.08f);lineTo(w*.66f,h*.18f);lineTo(w*.82f,h*.37f);lineTo(w*.77f,h*.58f);lineTo(w*.68f,h*.72f);lineTo(w*.65f,h*.96f);lineTo(w*.52f,h*.91f);lineTo(w*.47f,h*.73f);lineTo(w*.31f,h*.83f);lineTo(w*.17f,h*.69f);lineTo(w*.11f,h*.42f);close()}
 drawPath(land,Color(0xFF527B50));drawPath(land,Color(0xFFD5B36A),style=Stroke(4f))
 if(travelling){val route=travelRoutePath(w,h,current,selected);drawPath(route,Color(0xFFFFD879),style=Stroke(width=5f));drawPath(route,Color(0xFFFFF1C9),style=Stroke(width=1.5f))}
 cities.forEach{c->val p=Offset(w*c.x,h*c.y);drawCircle(if(c==selected)Color(0xFFFFE7A0) else Color(0xFFD8B66A),if(c==selected)17f else 11f,p);drawCircle(Color(0xFF1B302D),if(c==selected)12f else 7f,p)}
 if(travelling){val pos=routePosition(current,selected,progress);val p=Offset(w*pos.first,h*pos.second);if(vehicleForTravel(vehicle)=="သင်္ဘော"){drawPath(Path().apply{moveTo(p.x-18f,p.y);lineTo(p.x+18f,p.y);lineTo(p.x+10f,p.y+13f);lineTo(p.x-10f,p.y+13f);close()},Color(0xFF8B4B2C));drawLine(Color.White,Offset(p.x,p.y-20f),Offset(p.x,p.y-2f),3f);drawPath(Path().apply{moveTo(p.x+2f,p.y-19f);lineTo(p.x+17f,p.y-6f);lineTo(p.x+2f,p.y-6f);close()},Color(0xFFFFE5A0)) }else{rotate(degrees=travelHeading(current,selected),pivot=p){
 drawRoundRect(Color(0xFFB65E32),topLeft=Offset(p.x-18f,p.y-10f),size=androidx.compose.ui.geometry.Size(36f,20f),cornerRadius=androidx.compose.ui.geometry.CornerRadius(5f))
 drawRoundRect(Color(0xFFEDC58A),topLeft=Offset(p.x-7f,p.y-7f),size=androidx.compose.ui.geometry.Size(14f,14f),cornerRadius=androidx.compose.ui.geometry.CornerRadius(3f))
 drawCircle(Color(0xFF242424),5f,Offset(p.x-11f,p.y+10f));drawCircle(Color(0xFF242424),5f,Offset(p.x+11f,p.y+10f))
 }}}
 }}
 }
 Column(Modifier.width(225.dp).fillMaxHeight().background(Color(0xFF2C1B10),RoundedCornerShape(12.dp)).padding(12.dp),verticalArrangement=Arrangement.spacedBy(7.dp)){
 Text("DESTINATION · SLOT $activeSlot",color=Color(0xFFE2B85F),fontWeight=FontWeight.Bold)
 OutlinedButton(onClick={writeSlot(context,activeSlot,current.name,cash,deposit,inventory,missionDone,vehicle,inventoryItems,missionProgress,completedMissions)}){Text("ဂိမ်းသိမ်းရန် · Save")}
 Text(selected.name,color=Color(0xFFFFE8B0),fontSize=23.sp,fontWeight=FontWeight.Bold);Text(selected.goods,color=Color(0xFFD8C39A))
 Text("လက်ရှိမြို့ · "+current.name,color=Color.White,fontSize=12.sp)
  Text("ကုန်လက်ကျန် · $inventory · Mission "+if(missionDone)"ပြီး" else "မပြီးသေး",color=Color(0xFFFFE8B0),fontSize=12.sp)
 Button(onClick={if(selected!=current&&cash>=5000){cash-=5000;progress=0f;travelling=true}},enabled=selected!=current&&!travelling){Text("သွားမည် · ခရီးစတင်ရန်")}
 OutlinedButton(onClick={selected=current;screen="city"}){Text("လက်ရှိမြို့ထဲဝင်ရန်")};OutlinedButton(onClick={screen="market"}){Text("ဈေး")};OutlinedButton(onClick={screen="bank"}){Text("ဘဏ်")};OutlinedButton(onClick={screen="depot"}){Text("ယာဉ်စခန်း")}
 OutlinedButton(onClick={screen="menu"}){Text("မီနူး")}
 }}
 "city"->NativeCityScene(current,{screen="dialogue"},{screen="market"},{screen="depot"},{screen="map"})
 "dialogue"->Business("မြို့ခံကုန်သည်",npcFor(current.name)+" · ဒေသခံကုန်သည်",npcLine(current.name)+"\nတာဝန်: "+missionFor(current.name),{screen="market"},{missionDone=current.name in completedMissions;val previousInventory=inventory;val e=claimMissionReward(EconomyState(cash,deposit,inventory,missionDone));cash=e.cash;inventory=e.inventory;missionDone=e.missionDone;if(e.inventory<previousInventory){val itemToConsume=inventoryItems.entries.firstOrNull{it.value>0}?.key;if(itemToConsume!=null){val count=inventoryItems.getValue(itemToConsume)-1;inventoryItems=if(count==0)inventoryItems-itemToConsume else inventoryItems+(itemToConsume to count)}};if(e.missionDone){completedMissions=completedMissions+current.name;missionProgress=missionProgress+(current.name to 1)};screen="city"},{screen="city"})
 "market"->ProductMarket(current,inventoryItems,cash,{item->val e=buyInventoryItem(cash,inventoryItems,item);cash=e.cash;inventoryItems=e.inventoryItems;inventory=e.inventory;if(e.cash<cash+10_000L)missionProgress=missionProgress+(current.name to ((missionProgress[current.name]?:0)+1))},{item->val e=sellInventoryItem(cash,inventoryItems,item);cash=e.cash;inventoryItems=e.inventoryItems;inventory=e.inventory},{screen="city"})
 "bank"->Business("ကုန်သည်ဘဏ်","ဦးဘ · ဘဏ်မန်နေဂျာ","လက်ကျန် "+cash+" ကျပ် · အပ်ငွေ "+deposit+" ကျပ်",{val e=depositFunds(EconomyState(cash,deposit,inventory,missionDone));cash=e.cash;deposit=e.deposit},{val e=withdrawFunds(EconomyState(cash,deposit,inventory,missionDone));cash=e.cash;deposit=e.deposit},{screen="map"})
 "depot"->Business("ယာဉ်စခန်း","သီရိ · ခရီးစဉ်စီမံသူ","ရွေးချယ်ထားသော ယာဉ်: "+vehicle,{vehicle="ကား";screen="city"},{vehicle="သင်္ဘော";screen="city"},{screen="city"})
 "travel"->Column(Modifier.fillMaxSize().background(Color(0xFF183B3B),RoundedCornerShape(12.dp)).padding(18.dp),verticalArrangement=Arrangement.Center,horizontalAlignment=Alignment.CenterHorizontally){
 Text(current.name+" မှ "+selected.name+" သို့",color=Color(0xFFFFD879),fontSize=26.sp,fontWeight=FontWeight.Bold)
 Text("မြေပုံပေါ်တွင် ယာဉ်ခရီး သွားလာနေသည်",color=Color.White,fontSize=17.sp)
 LinearProgressIndicator(progress=progress,modifier=Modifier.fillMaxWidth(.72f).padding(12.dp))
 Text("ခရီး "+(progress*100).toInt()+"%",color=Color(0xFFFFE8B0))
 }
 "arrival"->Column(Modifier.fillMaxSize().background(Color(0xFF2C1B10),RoundedCornerShape(14.dp)).padding(18.dp),verticalArrangement=Arrangement.Center,horizontalAlignment=Alignment.CenterHorizontally){
 AssetArt(cityArtwork(current.name),Modifier.fillMaxWidth(.72f).weight(1f),current.name+" destination")
 Text(current.name+" ကို ရောက်ရှိပါပြီ!",color=Color(0xFFFFD879),fontSize=28.sp,fontWeight=FontWeight.Bold)
 Text("ခရီးစဉ်ပြီးဆုံးပါပြီ · ယခုဘာဆက်လုပ်မလဲ?",color=Color.White,fontSize=17.sp)
 Row(horizontalArrangement=Arrangement.spacedBy(14.dp)){
 Button(onClick={selected=current;screen="city"}){Text("မြို့ထဲဝင်မည်")}
 OutlinedButton(onClick={selected=current;screen="map"}){Text("ခရီးဆက်မည်")}
 }
 }
 }
 }
 }
 }
}

private fun routeCurveBias(from:City,to:City):Float {
 val key=from.name+"-"+to.name
 return when(key) {
  "Yangon-Mandalay","Mandalay-Yangon" -> .16f
  "Yangon-Taunggyi","Taunggyi-Yangon" -> -.12f
  "Yangon-Mawlamyine","Mawlamyine-Yangon" -> .18f
  "Yangon-Dawei","Dawei-Yangon" -> .20f
  "Yangon-Sittwe","Sittwe-Yangon" -> -.22f
  "Mandalay-Bagan","Bagan-Mandalay" -> -.10f
  "Mandalay-Taunggyi","Taunggyi-Mandalay" -> .13f
  "Taunggyi-Inle","Inle-Taunggyi" -> .08f
  else -> if(from.x <= to.x) .12f else -.12f
 }
}
internal fun routePosition(from:City,to:City,t:Float):Pair<Float,Float> {
 val p=t.coerceIn(0f,1f);val dx=to.x-from.x;val dy=to.y-from.y;val bend=routeCurveBias(from,to)
 val cx=(from.x+to.x)/2f-dy*bend;val cy=(from.y+to.y)/2f+dx*bend;val u=1f-p
 return (u*u*from.x+2f*u*p*cx+p*p*to.x) to (u*u*from.y+2f*u*p*cy+p*p*to.y)
}
internal fun travelRoutePath(width:Float,height:Float,from:City,to:City):Path {
 val dx=to.x-from.x;val dy=to.y-from.y;val bend=routeCurveBias(from,to)
 val control=Offset(width*((from.x+to.x)/2f-dy*bend),height*((from.y+to.y)/2f+dx*bend))
 return Path().apply { moveTo(width*from.x,height*from.y);quadraticTo(control.x,control.y,width*to.x,height*to.y) }
}
internal fun travelHeading(from:City,to:City):Float = Math.toDegrees(kotlin.math.atan2((to.y-from.y).toDouble(),(to.x-from.x).toDouble())).toFloat()
internal fun travelDurationMillis(from:City,to:City):Long {
 val dx=(to.x-from.x)*1000f;val dy=(to.y-from.y)*1000f;val distance=kotlin.math.sqrt(dx*dx+dy*dy)
 val key=from.name+"-"+to.name
 val factor=when(key) { "Yangon-Taunggyi","Taunggyi-Yangon","Yangon-Mandalay","Mandalay-Yangon" -> 1.25f; "Yangon-Dawei","Dawei-Yangon","Yangon-Sittwe","Sittwe-Yangon" -> 1.45f; "Mandalay-Bagan","Bagan-Mandalay","Taunggyi-Inle","Inle-Taunggyi" -> .85f; else -> 1f }
 return (2200L+(distance*4.2f*factor).toLong()).coerceIn(4500L,12000L)
}
internal fun npcFor(city:String)=when(city){"Yangon"->"မေသဇင်";"Mandalay"->"ကိုသီဟ";"Bagan"->"ဒေါ်ခင်လှ";"Taunggyi"->"စိုင်းထွန်း";"Mawlamyine"->"မင်းသက်";"Dawei"->"မေဖြိုး";"Sittwe"->"ဦးအောင်";else->"နန်းဝါ"}
private fun npcLine(city:String)=when(city){"Yangon"->"ဆိပ်ကမ်းကနေ အထည်နဲ့ ဆန်ကုန်သွယ်မှုက အကျိုးအမြတ်ကောင်းပါတယ်။";"Mandalay"->"ပိုးထည်နဲ့ လက်မှုပစ္စည်းတွေကို မြို့အနှံ့ တင်ပို့နိုင်ပါတယ်။";"Bagan"->"ယွန်းထည်နဲ့ ဒေသထွက်လက်မှုပစ္စည်းတွေကို စုဆောင်းပါ။";"Taunggyi"->"လက်ဖက်နဲ့ ကော်ဖီဟာ ဒီဒေသရဲ့ အဓိကကုန်ပစ္စည်းပါ။";"Mawlamyine"->"ရော်ဘာနဲ့ ပင်လယ်စာတွေကို ဈေးကောင်းရချိန် ရောင်းပါ။";"Dawei"->"သီဟိုဠ်စေ့နဲ့ ငါးလုပ်ငန်းကုန်တွေကို စမ်းသပ်ပါ။";"Sittwe"->"ဆန်နဲ့ ရေထွက်ကုန်တွေကို ကမ်းရိုးတန်းတစ်လျှောက် ရောင်းဝယ်ပါ။";else->"အင်းလေးဒေသထွက် ခရမ်းချဉ်သီးနဲ့ လက်မှုပစ္စည်းတွေကို ကုန်သွယ်ပါ။"}
internal fun missionFor(city:String)=when(city){"Yangon"->"အထည် ၁ ထုပ် ဝယ်ယူရန်";"Mandalay"->"ပိုးထည် ၁ ထုပ် ရောင်းချရန်";"Bagan"->"ယွန်းထည် ကုန်သွယ်ရန်";"Taunggyi"->"လက်ဖက်ကုန် ဝယ်ယူရန်";"Mawlamyine"->"ရော်ဘာ ကုန်သွယ်ရန်";"Dawei"->"သီဟိုဠ်စေ့ ဝယ်ယူရန်";"Sittwe"->"ဆန် ကုန်သွယ်ရန်";else->"ဒေသထွက်ကုန် ဝယ်ယူရန်"}
@Composable private fun ProductMarket(city:City,inventoryItems:Map<String,Int>,cash:Long,buy:(String)->Unit,sell:(String)->Unit,back:()->Unit){
 var selectedGood by remember { mutableStateOf("ဆန်") }
 val inventory=inventoryItems.values.sum()
 Column(Modifier.fillMaxSize().padding(18.dp).background(Color(0xFF3A2819),RoundedCornerShape(14.dp)).padding(18.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
 Text(city.name+" · ကုန်သွယ်ရေးဈေး",color=Color(0xFFFFD879),fontSize=25.sp,fontWeight=FontWeight.Bold)
 AssetArt("myanmar_game_assets_hd_all16/scenes/14_traditional_market_stall.webp",Modifier.fillMaxWidth().height(154.dp), "ရိုးရာဈေးဆိုင်")
 Row(horizontalArrangement=Arrangement.spacedBy(14.dp),verticalAlignment=Alignment.CenterVertically){
 listOf("ဆန်","ပိုးထည်","လက်ဖက်").forEachIndexed{i,name->Column(Modifier.weight(1f).background(if(selectedGood==name)Color(0xFFFFE6B5) else Color(0xFFF0D7A2),RoundedCornerShape(10.dp)).padding(10.dp).pointerInput(name){detectTapGestures(onTap={selectedGood=name})},horizontalAlignment=Alignment.CenterHorizontally){
 Canvas(Modifier.size(70.dp)){when(i){0->for(k in 0..4)drawOval(Color(0xFFE8D6A2),topLeft=Offset(size.width*(.12f+k*.13f),size.height*.25f),size=androidx.compose.ui.geometry.Size(size.width*.2f,size.height*.5f));1->drawRect(Color(0xFF9A4B37),topLeft=Offset(size.width*.18f,size.height*.15f),size=androidx.compose.ui.geometry.Size(size.width*.64f,size.height*.7f));else->for(k in 0..3)drawOval(Color(0xFF477A45),topLeft=Offset(size.width*(.12f+k*.19f),size.height*.2f),size=androidx.compose.ui.geometry.Size(size.width*.22f,size.height*.62f))}}
 Text(name,color=Color(0xFF422815),fontWeight=FontWeight.Bold);Text("10,000 ကျပ်",color=Color(0xFF70451E),fontSize=12.sp);Text("လက်ကျန် "+(inventoryItems[name]?:0),color=Color(0xFF70451E),fontSize=10.sp)
 }}
 Text("ငွေ: "+cash+" ကျပ် · ကုန်လက်ကျန်: "+inventory,color=Color.White)
 Row(horizontalArrangement=Arrangement.spacedBy(10.dp)){Button(onClick={buy(selectedGood)}){Text(selectedGood+" ဝယ်ရန်")};Button(onClick={sell(selectedGood)},enabled=(inventoryItems[selectedGood]?:0)>0){Text(selectedGood+" ရောင်းရန်")};OutlinedButton(onClick=back){Text("ပြန်")}}
 }
}
}
@Composable private fun NativeCityScene(city:City, talk:()->Unit, market:()->Unit, depot:()->Unit, back:()->Unit){
 Column(Modifier.fillMaxSize().padding(14.dp).background(Color(0xFF2C1B10),RoundedCornerShape(12.dp)).padding(12.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
 Text(city.name+" · CITY DISTRICT",color=Color(0xFFFFD879),fontSize=22.sp,fontWeight=FontWeight.Bold)
 // Render the city illustration once. Fit preserves the complete artwork instead of
 // stretching a narrow crop across the landscape screen.
 AssetArt(cityArtwork(city.name),Modifier.fillMaxWidth().weight(1f).fillMaxHeight(),city.name+" မြို့နောက်ခံ")
 Text(city.goods,color=Color(0xFFE8C987),fontSize=13.sp)
 Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){Button(onClick=talk){Text("NPC နှင့် စကားပြော")};Button(onClick=market){Text("ဈေး")};Button(onClick=depot){Text("ယာဉ်စခန်း")};OutlinedButton(onClick=back){Text("ပြန်")}}
 }
}

@Composable private fun Business(title:String,speaker:String,description:String,primary:()->Unit,secondary:()->Unit,back:()->Unit){
 Column(Modifier.fillMaxSize().padding(12.dp).background(Color(0xFFF1D8A6),RoundedCornerShape(14.dp)).padding(12.dp),
  verticalArrangement=Arrangement.spacedBy(5.dp),horizontalAlignment=Alignment.CenterHorizontally){
  Text(title,color=Color(0xFF4C2A14),fontSize=23.sp,fontWeight=FontWeight.Bold)
  val sceneArt=when {
   title.contains("ဘဏ်")->"myanmar_game_assets_hd_all16/scenes/13_bank_office_counter.webp"
   title.contains("ဈေး") || title.contains("ဈေးကွက်")->"myanmar_game_assets_hd_all16/scenes/14_traditional_market_stall.webp"
   title.contains("ယာဉ်စခန်း")->"myanmar_game_assets_hd_all16/scenes/16_oxcart_truck_warehouse.webp"
   title.contains("ခရီး")->"myanmar_game_assets_hd_all16/scenes/15_river_cargo_dock.webp"
   else->npcArtwork(speaker)
  }
  AssetArt(sceneArt,Modifier.fillMaxWidth().weight(1f).fillMaxHeight(),title+" scene")
  AssetArt(npcArtwork(speaker),Modifier.size(54.dp).clip(CircleShape),speaker+" portrait",ContentScale.Crop)
  Text(speaker,color=Color(0xFF70451E),fontSize=16.sp,fontWeight=FontWeight.Bold)
  Text(description,color=Color(0xFF392310),fontSize=13.sp,maxLines=2)
  Row(horizontalArrangement=Arrangement.spacedBy(8.dp),verticalAlignment=Alignment.CenterVertically){
   Button(onClick=primary){Text("ဆောင်ရွက်ရန်")}
   OutlinedButton(onClick=secondary){Text("နောက်တစ်ခု")}
   OutlinedButton(onClick=back){Text("ပြန်")}
  }
 }
}
