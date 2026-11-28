export type DialogueChoice = { id: string; label: string; next: string };
export type DialogueNode = { id: string; speaker: string; portrait: string; text: string; choices?: DialogueChoice[]; next?: string };
export type ChapterDialogue = { chapterId: number; opening: string; nodes: Record<string, DialogueNode> };

const chapters: ChapterDialogue[] = [
  { chapterId: 1, opening: "mentor", nodes: {
    mentor: { id: "mentor", speaker: "U Ba Than", portrait: "🧓", text: "Every great trading house begins with one honest deal. Your first stock is small, so study the price before you risk your coins.", choices: [{ id: "careful", label: "I will trade carefully and learn the market.", next: "careful" }, { id: "bold", label: "I want to grow quickly. I will take a chance.", next: "bold" }] },
    careful: { id: "careful", speaker: "U Ba Than", portrait: "🧓", text: "Good. Patience lets you see what others overlook. Make three sound transactions, and the road will open.", next: "end" },
    bold: { id: "bold", speaker: "U Ba Than", portrait: "🧓", text: "Courage has its place, but never confuse speed with wisdom. Keep enough coins to recover from a poor bargain.", next: "end" },
    end: { id: "end", speaker: "U Ba Than", portrait: "🧓", text: "The first lesson is yours. I will be watching your progress." }
  }},
  { chapterId: 2, opening: "captain", nodes: {
    captain: { id: "captain", speaker: "Captain Aung Kyaw", portrait: "🧑‍✈️", text: "Mandalay's market is calling. A route is more than a line on a map: it is time, cost, and the promise you make to a customer.", choices: [{ id: "speed", label: "Choose the fastest route.", next: "speed" }, { id: "cost", label: "Compare the fare and cargo capacity first.", next: "cost" }] },
    speed: { id: "speed", speaker: "Captain Aung Kyaw", portrait: "🧑‍✈️", text: "A quick arrival can win a deal. Just remember that speed often asks a higher price.", next: "end" },
    cost: { id: "cost", speaker: "Captain Aung Kyaw", portrait: "🧑‍✈️", text: "A sensible captain checks the whole journey. The cheapest departure is not always the best value.", next: "end" },
    end: { id: "end", speaker: "Captain Aung Kyaw", portrait: "🧑‍✈️", text: "Visit another city and learn how a new market changes the value of your cargo." }
  }},
  { chapterId: 3, opening: "may", nodes: {
    may: { id: "may", speaker: "May Thiri", portrait: "👩‍💼", text: "Your company is attracting attention. I have compared the market boards, and steady margins could take us beyond fifteen thousand coins.", choices: [{ id: "records", label: "Track every purchase and sale.", next: "records" }, { id: "demand", label: "Follow the strongest local demand.", next: "demand" }] },
    records: { id: "records", speaker: "May Thiri", portrait: "👩‍💼", text: "Excellent. Clear records reveal which routes and goods actually make money.", next: "end" },
    demand: { id: "demand", speaker: "May Thiri", portrait: "👩‍💼", text: "A good instinct. Demand can move quickly, so check the local quote before every order.", next: "end" },
    end: { id: "end", speaker: "May Thiri", portrait: "👩‍💼", text: "Let's turn that wallet into a foundation for a lasting business." }
  }},
  { chapterId: 4, opening: "mentor", nodes: {
    mentor: { id: "mentor", speaker: "U Ba Than", portrait: "🧓", text: "Loose stock is vulnerable. A Trading Post or warehouse gives your growing company a place to organize its work.", choices: [{ id: "trading", label: "Build a Trading Post.", next: "trading" }, { id: "storage", label: "Invest in storage and logistics.", next: "storage" }] },
    trading: { id: "trading", speaker: "U Ba Than", portrait: "🧓", text: "A good counter builds trust. Make sure your daily income can support its running costs.", next: "end" },
    storage: { id: "storage", speaker: "U Ba Than", portrait: "🧓", text: "Planning for stock is wise. Choose the business that fits your next trading goal.", next: "end" },
    end: { id: "end", speaker: "U Ba Than", portrait: "🧓", text: "Establish your first business and give this company a proper home." }
  }},
  { chapterId: 5, opening: "may", nodes: {
    may: { id: "may", speaker: "May Thiri", portrait: "👩‍💼", text: "We cannot do everything ourselves anymore. A reliable team will help us keep accounts, cargo, and customers in order.", choices: [{ id: "accounts", label: "Hire someone to keep the books.", next: "accounts" }, { id: "operations", label: "Strengthen daily operations first.", next: "operations" }] },
    accounts: { id: "accounts", speaker: "May Thiri", portrait: "👩‍💼", text: "Accurate accounts protect a business from hidden losses. A strong choice.", next: "end" },
    operations: { id: "operations", speaker: "May Thiri", portrait: "👩‍💼", text: "Operations keep promises moving. Choose staff whose skills match the work ahead.", next: "end" },
    end: { id: "end", speaker: "May Thiri", portrait: "👩‍💼", text: "Hire two employees and we can share the load." }
  }},
  { chapterId: 6, opening: "captain", nodes: {
    captain: { id: "captain", speaker: "Captain Aung Kyaw", portrait: "🧑‍✈️", text: "One vehicle limits the contracts we can accept. A second carrier gives us flexibility when a route is busy or cargo is heavy.", choices: [{ id: "capacity", label: "Prioritize carrying capacity.", next: "capacity" }, { id: "flexibility", label: "Keep a second transport option ready.", next: "flexibility" }] },
    capacity: { id: "capacity", speaker: "Captain Aung Kyaw", portrait: "🧑‍✈️", text: "Large loads can be efficient, but never exceed the capacity of your active vehicle.", next: "end" },
    flexibility: { id: "flexibility", speaker: "Captain Aung Kyaw", portrait: "🧑‍✈️", text: "A flexible fleet can adapt to changing routes. Remember to maintain each vehicle.", next: "end" },
    end: { id: "end", speaker: "Captain Aung Kyaw", portrait: "🧑‍✈️", text: "Add another vehicle and our network can reach further." }
  }},
  { chapterId: 7, opening: "rival", nodes: {
    rival: { id: "rival", speaker: "Ko Zaw Min", portrait: "🧔", text: "Four cities, is it? I have traders in every market. Let's see whether your company can build a network that lasts.", choices: [{ id: "compete", label: "I will compete on price and speed.", next: "compete" }, { id: "trust", label: "I will win customers through reliability.", next: "trust" }] },
    compete: { id: "compete", speaker: "Ko Zaw Min", portrait: "🧔", text: "Bold words. Watch the local supply and demand; a price war can hurt both sides.", next: "end" },
    trust: { id: "trust", speaker: "Ko Zaw Min", portrait: "🧔", text: "Reliability has value. I respect a trader who delivers what was promised.", next: "end" },
    end: { id: "end", speaker: "Ko Zaw Min", portrait: "🧔", text: "Visit four cities. Then we will see whose network is stronger." }
  }},
  { chapterId: 8, opening: "mentor", nodes: {
    mentor: { id: "mentor", speaker: "U Ba Than", portrait: "🧓", text: "You have travelled far from your first small deal. Now build three businesses and prepare ten units of cargo. A true network must stand on its own.", choices: [{ id: "legacy", label: "I want to build something that will outlast me.", next: "legacy" }, { id: "challenge", label: "I am ready for the final challenge.", next: "challenge" }] },
    legacy: { id: "legacy", speaker: "U Ba Than", portrait: "🧓", text: "Then build with care. A legacy is measured by the people and opportunities it supports.", next: "end" },
    challenge: { id: "challenge", speaker: "U Ba Than", portrait: "🧓", text: "That is the spirit. Let every decision prove what you have learned.", next: "end" },
    end: { id: "end", speaker: "U Ba Than", portrait: "🧓", text: "Complete the final objective, and the Golden Routes will be yours to explore freely." }
  }}
];

export function getChapterDialogue(chapterId: number): ChapterDialogue | undefined {
  return chapters.find(chapter => chapter.chapterId === chapterId);
}

export function getDialogueNode(dialogue: ChapterDialogue, nodeId: string): DialogueNode | undefined {
  return dialogue.nodes[nodeId];
}
