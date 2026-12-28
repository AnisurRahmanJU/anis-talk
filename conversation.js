// 100 topics × 50 questions and answers.  "English|বাংলা"
const GROUPS = {
"Daily life":"family|পরিবার;friends|বন্ধু;daily routine|দৈনিক রুটিন;mornings|সকালবেলা;cooking|রান্না;housework|ঘরের কাজ;neighbours|প্রতিবেশী;pets|পোষা প্রাণী;hobbies|শখ;weekends|ছুটির দিন",
"Food":"breakfast|সকালের নাস্তা;lunch|দুপুরের খাবার;dinner|রাতের খাবার;restaurants|রেস্তোরাঁ;street food|রাস্তার খাবার;fruit|ফল;tea and coffee|চা ও কফি;healthy food|স্বাস্থ্যকর খাবার;Bengali food|বাঙালি খাবার;sweets|মিষ্টি",
"Shopping":"shopping|কেনাকাটা;clothes|জামাকাপড়;prices|দাম;online shopping|অনলাইন কেনাকাটা;the market|বাজার;discounts|ছাড়;returns|পণ্য ফেরত;mobile phones|মোবাইল ফোন;gifts|উপহার;payments|টাকা পরিশোধ",
"Travel":"travel|ভ্রমণ;airports|বিমানবন্দর;trains|ট্রেন;buses|বাস;rickshaws|রিকশা;hotels|হোটেল;directions|পথনির্দেশ;passports|পাসপোর্ট;the sea beach|সমুদ্র সৈকত;tourist places|দর্শনীয় স্থান",
"Work":"job interviews|চাকরির ইন্টারভিউ;office work|অফিসের কাজ;meetings|মিটিং;emails|ইমেইল;teamwork|দলগত কাজ;leave requests|ছুটির আবেদন;salaries|বেতন;business|ব্যবসা;freelancing|ফ্রিল্যান্সিং;career goals|পেশার লক্ষ্য",
"Study":"school|স্কুল;college|কলেজ;university|বিশ্ববিদ্যালয়;exams|পরীক্ষা;homework|বাড়ির কাজ;learning English|ইংরেজি শেখা;libraries|গ্রন্থাগার;online classes|অনলাইন ক্লাস;science|বিজ্ঞান;maths|গণিত",
"Health":"doctor visits|ডাক্তার দেখানো;medicine|ওষুধ;exercise|ব্যায়াম;sleep|ঘুম;stress|মানসিক চাপ;hospitals|হাসপাতাল;teeth care|দাঁতের যত্ন;clean water|বিশুদ্ধ পানি;walking|হাঁটা;first aid|প্রাথমিক চিকিৎসা",
"Technology":"computers|কম্পিউটার;the internet|ইন্টারনেট;social media|সোশ্যাল মিডিয়া;artificial intelligence|কৃত্রিম বুদ্ধিমত্তা;video calls|ভিডিও কল;passwords|পাসওয়ার্ড;apps|অ্যাপ;web design|ওয়েব ডিজাইন;photography|ফটোগ্রাফি;mobile banking|মোবাইল ব্যাংকিং",
"Culture":"festivals|উৎসব;Eid|ঈদ;Pohela Boishakh|পহেলা বৈশাখ;weddings|বিয়ে;birthdays|জন্মদিন;music|সংগীত;movies|সিনেমা;books|বই;cricket|ক্রিকেট;football|ফুটবল",
"World":"the weather|আবহাওয়া;the rainy season|বর্ষাকাল;the environment|পরিবেশ;pollution|দূষণ;traffic|যানজট;village life|গ্রামের জীবন;city life|শহরের জীবন;money saving|টাকা সঞ্চয়;time management|সময় ব্যবস্থাপনা;dreams|স্বপ্ন"
};
// 50 questions and answers for every topic. EN question|BN|EN answer|BN
const QA = `
What do you know about {t}?|{b} সম্পর্কে আপনি কী জানেন?|I know the basics.|আমি প্রাথমিক বিষয়গুলো জানি।
Do you like the topic of {t}?|{b} বিষয়টি আপনার ভালো লাগে?|Yes, I like it very much.|হ্যাঁ, খুব ভালো লাগে।
Why does {t} matter?|{b} কেন গুরুত্বপূর্ণ?|It affects our lives.|এটি আমাদের জীবনে প্রভাব ফেলে।
When did you first learn about {t}?|{b} সম্পর্কে প্রথম কবে জেনেছেন?|I learned about it as a child.|ছোটবেলায় জেনেছি।
Who taught you about {t}?|{b} সম্পর্কে কে শিখিয়েছে?|My parents taught me first.|প্রথমে আমার বাবা-মা শিখিয়েছেন।
Where can I learn about {t}?|{b} সম্পর্কে কোথায় শিখতে পারি?|You can learn online.|অনলাইনে শিখতে পারেন।
How often do you think about {t}?|{b} নিয়ে কতবার ভাবেন?|I think about it often.|প্রায়ই ভাবি।
Can you explain {t} simply?|{b} সহজভাবে বুঝিয়ে বলবেন?|Sure, I will use easy words.|অবশ্যই, সহজ শব্দে বলব।
What is good about {t}?|{b} এর ভালো দিক কী?|It teaches us many things.|এটি আমাদের অনেক কিছু শেখায়।
What is difficult about {t}?|{b} এর কঠিন দিক কী?|Starting is the hardest part.|শুরু করাটাই সবচেয়ে কঠিন।
Do you have any experience with {t}?|{b} নিয়ে অভিজ্ঞতা আছে?|Yes, I have a little.|হ্যাঁ, অল্প আছে।
How was your experience with {t}?|{b} নিয়ে আপনার অভিজ্ঞতা কেমন ছিল?|It was quite good.|বেশ ভালো ছিল।
Do you talk about {t} with friends?|বন্ধুদের সাথে {b} নিয়ে কথা বলেন?|Yes, sometimes we do.|হ্যাঁ, মাঝে মাঝে বলি।
What does your family think about {t}?|{b} নিয়ে আপনার পরিবার কী ভাবে?|They think it is useful.|তারা মনে করে এটি দরকারি।
Is {t} popular in Bangladesh?|বাংলাদেশে কি {b} জনপ্রিয় বিষয়?|Many people talk about it.|অনেকেই এটি নিয়ে কথা বলে।
Has your idea about {t} changed?|{b} সম্পর্কে আপনার ধারণা বদলেছে?|Yes, I understand it better now.|হ্যাঁ, এখন ভালো বুঝি।
What word comes to mind with {t}?|{b} শুনলে কোন শব্দ মনে আসে?|The word experience comes to mind.|অভিজ্ঞতা শব্দটি মনে আসে।
Can you give an example about {t}?|{b} নিয়ে একটি উদাহরণ দেবেন?|I can share one from my life.|আমার জীবন থেকে একটি বলতে পারি।
What would you like to know about {t}?|{b} সম্পর্কে কী জানতে চান?|I want to know useful facts.|দরকারি তথ্য জানতে চাই।
Do you read about {t}?|{b} নিয়ে কিছু পড়েন?|Yes, I read short articles.|হ্যাঁ, ছোট লেখা পড়ি।
Do you watch videos about {t}?|{b} নিয়ে ভিডিও দেখেন?|I watch them on weekends.|ছুটির দিনে দেখি।
Would you teach others about {t}?|অন্যদের {b} সম্পর্কে শেখাবেন?|Yes, after I learn more.|হ্যাঁ, আরও শেখার পর।
What mistake do people make about {t}?|{b} নিয়ে মানুষ কী ভুল করে?|They decide without enough information.|তারা যথেষ্ট না জেনে সিদ্ধান্ত নেয়।
What advice do you have about {t}?|{b} নিয়ে আপনার পরামর্শ কী?|Be patient and keep learning.|ধৈর্য ধরে শিখতে থাকুন।
Is {t} easy to understand?|{b} বোঝা কি সহজ?|It becomes easy with practice.|অনুশীলনে সহজ হয়ে যায়।
What did you hear recently about {t}?|{b} নিয়ে সম্প্রতি কী শুনেছেন?|I heard an interesting story.|একটি মজার গল্প শুনেছি।
Do you have a question about {t}?|{b} নিয়ে কোনো প্রশ্ন আছে?|Yes, where should I begin?|হ্যাঁ, কোথা থেকে শুরু করব?
Can we discuss {t} today?|আজ {b} নিয়ে আলোচনা করতে পারি?|Of course, let us begin.|অবশ্যই, শুরু করি।
How much time can you give to {t}?|{b} এর জন্য কতটা সময় দিতে পারেন?|About ten minutes a day.|দিনে প্রায় দশ মিনিট।
What is your opinion on {t}?|{b} নিয়ে আপনার মতামত কী?|I think it deserves attention.|আমার মতে এতে মনোযোগ দেওয়া উচিত।
Do children need to learn about {t}?|শিশুদের কি {b} সম্পর্কে শেখা দরকার?|Yes, in a simple way.|হ্যাঁ, সহজভাবে।
How is {t} seen in villages?|গ্রামে {b} কীভাবে দেখা হয়?|It can differ from place to place.|জায়গাভেদে ভিন্ন হতে পারে।
How is {t} seen in cities?|শহরে {b} কীভাবে দেখা হয়?|People have different views.|মানুষের ভিন্ন ভিন্ন মত আছে।
What makes {t} interesting?|{b} কেন আকর্ষণীয়?|There is always something new.|সবসময় নতুন কিছু থাকে।
Do you remember a story about {t}?|{b} নিয়ে কোনো গল্প মনে আছে?|Yes, I remember a funny one.|হ্যাঁ, একটি মজার গল্প মনে আছে।
How would you describe {t}?|{b} কীভাবে বর্ণনা করবেন?|I would call it meaningful.|আমি একে অর্থবহ বলব।
Who knows a lot about {t}?|{b} সম্পর্কে কে অনেক জানেন?|An experienced person can help.|অভিজ্ঞ কেউ সাহায্য করতে পারেন।
Can technology help with {t}?|{b} বিষয়ে প্রযুক্তি সাহায্য করতে পারে?|It can help us find information.|এটি তথ্য খুঁজতে সাহায্য করে।
What should a beginner know about {t}?|{b} বিষয়ে নতুনদের কী জানা উচিত?|Start with the simple things.|সহজ বিষয় দিয়ে শুরু করুন।
Are you interested in {t}?|{b} নিয়ে আপনার আগ্রহ আছে?|Yes, I am very interested.|হ্যাঁ, আমি খুব আগ্রহী।
What will you do next about {t}?|{b} নিয়ে এরপর কী করবেন?|I will read more this week.|এই সপ্তাহে আরও পড়ব।
Can you say one sentence about {t}?|{b} নিয়ে একটি বাক্য বলবেন?|I enjoy learning about it.|এটি সম্পর্কে শিখতে ভালো লাগে।
Do you need help with {t}?|{b} নিয়ে সাহায্য দরকার?|Yes, please guide me.|হ্যাঁ, আমাকে পথ দেখান।
Shall we practise talking about {t}?|{b} নিয়ে কথা বলার অনুশীলন করব?|Yes, I am ready.|হ্যাঁ, আমি প্রস্তুত।
What did you learn today about {t}?|আজ {b} সম্পর্কে কী শিখলেন?|I learned a new sentence.|একটি নতুন বাক্য শিখেছি।
Is it useful to discuss {t}?|{b} নিয়ে আলোচনা করা কি উপকারী?|Yes, we can share ideas.|হ্যাঁ, মত বিনিময় করা যায়।
Do people agree about {t}?|{b} নিয়ে সবাই কি একমত?|Not always, and that is fine.|সবসময় নয়, আর সেটা ঠিক আছে।
How can we know more about {t}?|{b} সম্পর্কে আরও কীভাবে জানব?|We can ask and read.|জিজ্ঞেস করে ও পড়ে জানতে পারি।
Would you like to continue with {t}?|{b} নিয়ে আরও কথা বলবেন?|Sure, ask me another question.|অবশ্যই, আরেকটি প্রশ্ন করুন।
Did you enjoy our talk on {t}?|{b} নিয়ে আলাপটি ভালো লেগেছে?|Yes, thank you very much.|হ্যাঁ, অনেক ধন্যবাদ।
`.trim().split("\n").map(r => r.split("|"));
const TOPICS = Object.entries(GROUPS).flatMap(([group, s]) =>
  s.split(";").map(x => { const [en, bn] = x.split("|"); return { group, en, bn }; }));
function conversations(topic) {
  const fill = s => s.replaceAll("{t}", topic.en).replaceAll("{b}", topic.bn);
  return QA.map(([q, qb, a, ab]) => ({ title: fill(q), lines: [{ who: 0, en: fill(q), bn: fill(qb) }, { who: 1, en: fill(a), bn: fill(ab) }] }));
}
// A real hand-written scene, like the video
const INTERVIEW = { title: "A job interview", lines: [
 ["Good morning. Please have a seat.","সুপ্রভাত। অনুগ্রহ করে বসুন।"],
 ["Good morning sir, thank you for inviting me.","সুপ্রভাত স্যার, আমাকে ডাকার জন্য ধন্যবাদ।"],
 ["Please tell me about your education.","আপনার শিক্ষাগত যোগ্যতা সম্পর্কে বলুন।"],
 ["I completed my degree in computer science.","আমি কম্পিউটার বিজ্ঞানে ডিগ্রি সম্পন্ন করেছি।"],
 ["Do you have any other skills?","আপনার আর কোনো দক্ষতা আছে?"],
 ["I also earned a certificate in web design.","আমি ওয়েব ডিজাইনে একটি সার্টিফিকেটও পেয়েছি।"]
].map(([en, bn], i) => ({ who: i % 2, en, bn })) };

// Longer conversations: three related questions each (numbers point into QA)
const ANIS_SETS = [[0,3,4],[1,33,39],[10,11,34],[9,24,42],[5,38,47],[19,20,28],[2,8,29],[12,13,46],[14,31,32],[44,40,49]];
const PAIR_SETS = [[27,0,1],[26,5,23],[25,34,17],[15,22,29],[7,24,38],[18,36,37],[30,21,2],[43,41,16],[6,19,12],[45,35,48]];
const QA_ONLY = conversations;
conversations = topic => {
  const qa = QA_ONLY(topic);
  const join = (sets, label) => sets.map((s, n) => ({ title: `${label} ${n + 1}: ${qa[s[0]].title}`, lines: s.flatMap(k => qa[k].lines) }));
  return [...qa, ...join(ANIS_SETS, "Anis"), ...join(PAIR_SETS, "Roleplay")];
};

// Home screen icon and install settings. Needs only anis.png in the same folder.
(() => {
  document.querySelectorAll('link[rel="manifest"],link[rel="icon"],link[rel="apple-touch-icon"]').forEach(e => e.remove());
  const add = (tag, attrs) => document.head.appendChild(Object.assign(document.createElement(tag), attrs));
  const icon = new URL("anis.png", location.href).href, page = location.href.split(/[?#]/)[0];
  const manifest = {
    name: "Anis Conversation Assistant", short_name: "Anis", start_url: page, scope: new URL("./", page).href,
    display: "standalone", background_color: "#64216b", theme_color: "#64216b",
    icons: ["any", "maskable"].map(purpose => ({ src: icon, sizes: "512x512", type: "image/png", purpose }))
  };
  add("link", { rel: "manifest", href: "data:application/manifest+json," + encodeURIComponent(JSON.stringify(manifest)) });
  add("link", { rel: "icon", href: icon });
  add("link", { rel: "apple-touch-icon", href: icon });
  add("meta", { name: "theme-color", content: "#64216b" });
})();
