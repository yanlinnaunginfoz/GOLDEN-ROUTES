package com.goldenroutes.nativeapp

/** Native dialogue branches; each topic can be completed once and trust persists. */
internal object DialogueRules {
    data class Choice(
        val id: String,
        val label: String,
        val reply: String,
        val trustChange: Int
    )

    fun choices(npcIndex: Int, trust: Int, completedIds: Set<String> = emptySet()): List<Choice> {
        val friendly = trust >= 10
        val all = when (npcIndex) {
            0 -> listOf(
                Choice(
                    "market",
                    "ဈေးကွက်အကြောင်း မေးမြန်းမည်",
                    if (friendly) "ယုံကြည်စိတ်ချရတဲ့ ကုန်သည်ဖြစ်လာပြီနော်။ မန္တလေးဈေးကိုလည်း နှိုင်းယှဉ်ကြည့်ပါ။"
                    else "ရန်ကုန်မှာ ဆန်ဈေးကို စစ်ပြီးမှ ဝယ်ပါ။ ခရီးစရိတ်ကိုလည်း ထည့်တွက်ဖို့ မမေ့နဲ့။",
                    10
                ),
                Choice(
                    "delivery",
                    "ပို့ဆောင်ရေးတာဝန်အကြောင်း မေးမည်",
                    if (friendly) "မင်းရဲ့ ကြိုးစားမှုကို ယုံကြည်လာပြီ။ ဆန် ၂ ခုကို မန္တလေးအရောက် ပို့ပေးပါ။"\n                    else "ဆန် ၂ ခုကို မန္တလေးအရောက် ပို့ပေးပါ။ တာဝန်စာမျက်နှာမှာ အသေးစိတ်တွေ့နိုင်ပါတယ်။",
                    15
                )
            )
            1 -> listOf(
                Choice("prices", "ကုန်ဈေးနှုန်း အကြံဉာဏ်တောင်းမည်", "မြို့တိုင်းရဲ့ ဈေးကွက်ကို နှိုင်းယှဉ်ပြီး အမြတ်ကျန်မယ့် လမ်းကြောင်းကို ရွေးပါ။", 10),
                Choice("route", "ခရီးလမ်းကြောင်းအကြောင်း မေးမည်", "ပုဂံဘက်ကို သွားမယ်ဆိုရင် ခရီးစရိတ်နဲ့ လက်ကျန်ငွေကို ကြိုတွက်ထားပါ။", 5)
            )
            2 -> listOf(
                Choice("local_goods", "ဒေသထွက်ကုန်အကြောင်း မေးမည်", "ပုသိမ်ဒေသထွက် ပဲနဲ့ ဆန်တွေကို အရည်အသွေးစစ်ပြီးမှ ဝယ်ယူပါ။", 10),
                Choice("ledger", "ကုန်စာရင်းအကြောင်း မေးမည်", "ဝယ်ဈေးအရင်းကို မှတ်ထားမှ ရောင်းတဲ့အခါ အမြတ်အရှုံးကို မှန်မှန်ကန်ကန် သိနိုင်ပါတယ်။", 5)
            )
            else -> emptyList()
        }
        return all.filterNot { it.id in completedIds }
    }
}
