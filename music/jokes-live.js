/* THE JOKE ALBUMS — comedy shelves inside the music room.
   Owner's order (live call, Jan 1, 2027 ~3:41 AM): "No, we're
   going to do that shit now." Joke albums live on the shelves
   alongside the songs; each joke TYPE gets its own album; one
   shared OPEN MIC album where anybody can record their own
   joke and it saves; a JOKE OF THE DAY seat up top for the
   morning drive.

   THE SHARED SHELF (owner's order, Jan 1, 2027 ~5:45 AM:
   "Well, put that son of a bitch fuck there."): the albums are
   now wired to the site's own Supabase back door — table
   public.jokes_shared + storage bucket "jokes-audio", made by
   migration 202701010114_jokes_shared_shelf.sql. Signed-in
   members can drop a typed joke or a recorded joke into any
   album, and EVERYBODY in the room can read and play what
   everybody dropped, newest first, right beside the seeded 23.

   HONEST ROADS, stated plain in the room copy too:
   - Until that migration is switched on in the dashboard, the
     probe below finds no table and the shared lane stays in
     its honest dormant state: jokes save ON THIS PHONE ONLY
     and the room says so on its face. Nothing is faked.
   - If a shared upload ever fails, the joke saves on this
     phone instead and the page says "saved on this phone" —
     it never pretends a failed upload posted.
   - Guests can read and play everything; dropping a joke
     takes a sign-in, and the panel says so plainly.
   - The seeded albums TALK (owner's order, Jan 1, 2027
     ~7:54 AM: "That bitch better fucking talk it... We're
     playing it."): every seeded joke carries a clip in DD's
     own voice (the ddchat-voice-build pipeline, voice
     avocado_v2:vd2_r8_rep5k_2749_v068_28k_g5k — the same
     voice as his 13 DD joke clips on the DD'S VOICE shelf),
     hosted at /assets/audio/album-<album>-<nn>.mp3, setup
     then a beat then the punchline. Every card's main act
     is its big PLAY THE JOKE button; the stage and the Joke
     of the Day talk too. The words stay on the cards for
     folks who read. No robot voice, no fake audio, ever.
   - This module never touches the music player, the ride
     note, or the continuity engine. It only adds its own
     section under the shelves.
   - THE SHADE WIRE (Jan 1, 2027): every sound this module
     makes — seeded album clips, crew recordings on the
     shared shelf, on-this-phone mic recordings — publishes
     MediaSession through the one jkPublish road (joke title,
     album as artist, the cast picture as artwork), and the
     shade's play/pause/next/prev buttons drive the joke
     that's live. No second-class playback roads: a joke
     rides to the shade and keeps playing off-page exactly
     like a library track does. */
(function(){
"use strict";
var box=document.getElementById("jokeAlbums");
if(!box)return;

var ALBUMS=[
 {key:"yomama",icon:"🤣",name:"YO MAMA",grad:"linear-gradient(135deg,#3b1054,#B537F2 60%,#FF2E9E)",tag:"The first album he named. All love — mama jokes told the way the crew tells them.",
  jokes:[
   {t:"The Job Box",s:"Yo mama's lunchbox is so big,",p:"the crew thought it was the job box — the foreman tried to lock it up at quitting time.",a:"album-yomama-01.mp3"},
   {t:"Per Diem Leftovers",s:"Yo mama packs a lunch so big,",p:"she needs a per diem just for the leftovers.",a:"album-yomama-02.mp3"},
   {t:"Checked Bag",s:"Yo mama's purse is so big,",p:"the airport made her check it as a carry-on AND a personal item.",a:"album-yomama-03.mp3"},
   {t:"Two at a Time",s:"Yo mama is so strong,",p:"she carries the scaffold boards two at a time and asks who left the rest laying there.",a:"album-yomama-04.mp3"},
   {t:"Sunday Gravy",s:"Yo mama's Sunday gravy is so good,",p:"the preacher ended service early, talking about an 'appointment.'",a:"album-yomama-05.mp3"},
   {t:"The Negotiator",s:"Yo mama is so thrifty,",p:"she once talked a man down on a FREE sample.",a:"album-yomama-06.mp3"},
   {t:"Full Charge",s:"Yo mama's phone battery lasts longer",p:"than a Monday morning safety meeting — and that's saying something.",a:"album-yomama-07.mp3"},
   {t:"Raised Right",s:"Yo mama raised you so right,",p:"even the scale-house lady waves you through with a smile.",a:"album-yomama-08.mp3"},
   {t:"Early Bird",s:"Yo mama gets up so early,",p:"the rooster files a noise complaint.",a:"album-yomama-09.mp3"},
   {t:"Group Chat",s:"Yo mama's group chat is so big,",p:"the whole crew got the message before the foreman even sent it.",a:"album-yomama-10.mp3"},
   {t:"Church Fan",s:"Yo mama's church fan moves so much air,",p:"the choir asks her to sit in the back so the candles stay lit.",a:"album-yomama-11.mp3"},
   {t:"Double Recipe",s:"Yo mama never follows the recipe —",p:"she doubles it, feeds the whole street, and still sends you home with a plate.",a:"album-yomama-12.mp3"},
   {t:"The Belt Lesson",s:"Yo mama could snatch that belt so fast,",p:"the sound showed up about two seconds after the lesson did.",a:"album-yomama-13.mp3"},
   {t:"Front Porch News",s:"Yo mama knows everything that happens on this street",p:"before it happens — the evening news calls HER for updates.",a:"album-yomama-14.mp3"},
   {t:"Scaffold Supper",s:"Yo mama's supper is so big,",p:"she serves it off a scaffold board and the crew still asks for seconds from the second level.",a:"album-yomama-15.mp3"}
  ]},
 {key:"jobsite",icon:"🔨",name:"JOB SITE",grad:"linear-gradient(135deg,#4a1c00,#FF6A00 60%,#FFEA00)",tag:"Toolbox-talk humor. If you've worn the boots, you've lived every one of these.",
  jokes:[
   {t:"Hose or Hose",s:"The blaster had a choice — choose between a hose or a hose.",p:"He picked the hose, because the other hose was just the foreman yelling at him to hurry up.",a:"album-jobsite-01.mp3"},
   {t:"The Dead Man",s:"Why does the blaster use the dead man?",p:"So he doesn't have to hold the trigger while the foreman watches him take a nap.",a:"album-jobsite-02.mp3"},
   {t:"The Rainbow",s:"Why did the painter think he was gay?",p:"He kept staring at the rainbow on the wet paint and thought the job site was trying to tell him something.",a:"album-jobsite-03.mp3"},
   {t:"Paid Vacation",s:"Why didn't the blaster come out when the hose blew?",p:"He was getting a free blow from the hose — his paid vacation, and he wasn't clocking out early just because the foreman was panicking.",a:"album-jobsite-04.mp3"},
   {t:"Watch Himself Work",s:"Why did the painter bring a mirror to the job site?",p:"So he could watch himself work for once — the foreman does it all day.",a:"album-jobsite-05.mp3"},
   {t:"We're a Family Here",s:"The boss said, 'We're a family here.'",p:"Funny — my family never charged me for gloves.",a:"album-jobsite-06.mp3"},
   {t:"Heavy Metal",s:"What's a welder's favorite kind of music?",p:"Heavy metal. It's the only thing that sparks joy.",a:"album-jobsite-07.mp3"},
   {t:"Expired",s:"Safety said my harness was expired.",p:"I said, 'So is my patience — but we both keep showing up.'",a:"album-jobsite-08.mp3"},
   {t:"Every Level",s:"Why did the scaffold builder get promoted?",p:"He rose to every level.",a:"album-jobsite-09.mp3"},
   {t:"Vending Machine Kitchen",s:"Per diem is the company's way of saying:",p:"'We know that motel kitchen is a vending machine. Good luck.'",a:"album-jobsite-10.mp3"},
   {t:"How You Know It's Monday",s:"How do you know it's Monday on the job site?",p:"The coffee's weak, the crane's late, and the porta-john is already full.",a:"album-jobsite-11.mp3"},
   {t:"More Birthdays",s:"My hard hat has seen more birthdays",p:"than my supervisor has seen job sites.",a:"album-jobsite-12.mp3"},
   {t:"Paint Chips",s:"The old hand grabbed the greenhorn's wrist and said, 'Son, rule number one out here:'",p:"'We blast the paint chips OFF the steel. We do not eat 'em. That's a whole different snack.'",a:"album-jobsite-13.mp3"},
   {t:"Under Pressure",s:"Why does the blast pot never complain about the work?",p:"It spends all day under pressure and still shows up tomorrow. It fits right in with this crew.",a:"album-jobsite-14.mp3"},
   {t:"Sweet Talk",s:"Why does the blaster talk sweet to his nozzle every morning?",p:"Because a plugged nozzle is the only thing on this site that can stop him mid-sentence.",a:"album-jobsite-15.mp3"},
   {t:"A Little Thin",s:"The coating inspector measured my paint three times and said, 'It's a little thin.'",p:"I said, 'So's my paycheck — but you don't see me writing IT up.'",a:"album-jobsite-16.mp3"},
   {t:"Per Diem Math",s:"What's per diem math?",p:"The company sends grocery money, and somehow the gas-station hot dog still counts as a food group.",a:"album-jobsite-17.mp3"},
   {t:"Bucket of Steam",s:"They sent the new guy to the supply trailer for a bucket of steam.",p:"He's been gone two hours. At this point we're not sure if he's lost or just smarter than us.",a:"album-jobsite-18.mp3"},
   {t:"Two-Tone Custom",s:"The painter oversprayed the foreman's brand-new white truck.",p:"The foreman called it vandalism. The painter called it a two-tone custom job and asked where to send the invoice.",a:"album-jobsite-19.mp3"},
   {t:"Respirator Tan",s:"You can spot a painter at the grocery store easy.",p:"He's the one with a perfect tan line where the respirator sits — raccoon in reverse.",a:"album-jobsite-20.mp3"},
   {t:"Safety-Meeting Bingo",s:"We played safety-meeting bingo at the toolbox talk this morning.",p:"I won on 'back in my day' before the coffee even got cold.",a:"album-jobsite-21.mp3"},
   {t:"Scaffold Weather Report",s:"How do you know the wind's too high for the scaffold?",p:"When the seagulls are walking to work instead of flying, it's time to come down.",a:"album-jobsite-22.mp3"},
   {t:"Tank Break",s:"Why did the blaster go down in the tank and never come out for lunch?",p:"It's the only place on the job the foreman can't watch him.",a:"album-jobsite-23.mp3"},
   {t:"The Whole Watch",s:"Why did the whole watch leave?",p:"Because even the watch couldn't take another minute of the foreman's time-clock talk.",a:"album-jobsite-24.mp3"},
   {t:"The Whole Navy",s:"The blaster got stuck in the tank, so they had to deploy the submarine. They didn't just send a sub — they sent the whole navy.",p:"That blaster went in for a quick coat and decided the tank was a better workplace than the foreman's break room.",a:"album-jobsite-25.mp3"},
   {t:"Excuses Till Lunch",s:"He stopped shooting sand out the hose. What'd he do?",p:"He figured if he can't blast sand, he'll just blast the foreman with excuses till lunch.",a:"album-jobsite-26.mp3"},
   {t:"Tank Beach",s:"How much sand did the sand fill up the tank?",p:"Enough sand to turn that tank into a beach — and the foreman still asked why there was no room for his lunch cooler.",a:"album-jobsite-27.mp3"},
   {t:"Job Description",s:"Why did the blaster choose to go to the shipyards?",p:"Because the shipyard was the only place where getting blasted was actually in the job description.",a:"album-jobsite-28.mp3"},
   {t:"A Little Seasoning",s:"Why did the blaster pepper the other blaster?",p:"Because he wanted to add a little seasoning to the job site — and the other guy was already getting sandblasted enough.",a:"album-jobsite-29.mp3"},
   {t:"Mask Up",s:"Why didn't the painter mask up?",p:"Because he figured if the blaster can breathe sand all day, he could handle a little paint fumes without a mask.",a:"album-jobsite-30.mp3"},
   {t:"Dirty Pump",s:"Why didn't the painter clean the pump after?",p:"He left it dirty on purpose, so the next guy would think the foreman already did the hard work.",a:"album-jobsite-31.mp3"},
   {t:"The Only Break",s:"Why did the painter like huffing the paint fumes?",p:"Because he said it was the only break where the foreman couldn't tell him he was slacking off.",a:"album-jobsite-32.mp3"},
   {t:"Kiss-Up",s:"Why was the painter kissing the foreman's ass?",p:"He was hoping a little kiss-up would get him out of cleaning that pump and straight to lunch.",a:"album-jobsite-33.mp3"},
   {t:"Cover Up",s:"Why didn't the painter and the blaster get along?",p:"Because the painter kept trying to cover up the blaster's mess, and the blaster kept blasting right through the fresh paint.",a:"album-jobsite-34.mp3"},
   {t:"Black Beauty",s:"Why did the blaster cry when he heard he had to blast with Black Beauty?",p:"Because he thought Black Beauty sounded way too pretty to be covered in sand and paint all day.",a:"album-jobsite-35.mp3"},
   {t:"The Glass",s:"Why didn't the blaster change his glass?",p:"Because he figured if he can't see through it, the foreman can't see him napping behind it either.",a:"album-jobsite-36.mp3"},
   {t:"Fresh Coat",s:"Why did the painter come to the shipyard?",p:"He heard the ships needed a fresh coat and thought maybe he'd finally get to paint something bigger than a foreman's ego.",a:"album-jobsite-37.mp3"},
   {t:"The Navy Man",s:"What did the blaster say to the navy man?",p:"He told the navy man if he thinks sandblasting is tough, he should try sandblasting a foreman's attitude off a hull.",a:"album-jobsite-38.mp3"},
   {t:"Spaghetti Whip",s:"Why did the blaster cry when he heard he couldn't use spaghetti whip?",p:"Because he thought spaghetti whip meant lunch, and losing his lunch hit harder than any sand in the eyes.",a:"album-jobsite-39.mp3"},
   {t:"Pot of Gold",s:"Why did the painter find himself at the end of the rainbow?",p:"Because that's where the foreman promised the pot of gold if he finished the whole ship without a single drip.",a:"album-jobsite-40.mp3"},
   {t:"Steel Grit",s:"Why did the blaster say he wanted to blast with steel grit?",p:"He said regular sand was too soft, and he wanted something tough enough to scrape the foreman's attitude right off the hull.",a:"album-jobsite-41.mp3"},
   {t:"Pepper the Painter",s:"Why did the blaster pepper the painter?",p:"Because the painter asked for a little seasoning, and the blaster figured sand was close enough to pepper.",a:"album-jobsite-42.mp3"},
   {t:"Sponge Best",s:"Why did the blaster figure out of all the blasting materials he liked sponge the best?",p:"Because sponges soak up all the mess, and he figured if he blasted with them long enough, even the foreman might finally disappear.",a:"album-jobsite-43.mp3"},
   {t:"Something Salty",s:"Why did the blaster like blasting with salt?",p:"Because he wanted to season the hull and finally give the foreman something salty to complain about.",a:"album-jobsite-44.mp3"},
   {t:"Nail It Down",s:"Why did the carpenter and the blaster never connect?",p:"Because the carpenter kept trying to nail it down, and the blaster just wanted to blow it all apart.",a:"album-jobsite-45.mp3"},
   {t:"Soft Landing",s:"Why did the painter leave lint all in the paint job?",p:"He figured if he left the lint in, the foreman would finally have something soft to land on for once.",a:"album-jobsite-46.mp3"},
   {t:"Fluent Sand",s:"Why the blaster no speak English?",p:"Because his hose speaks fluent sand, and the foreman still can't understand a word of it.",a:"album-jobsite-47.mp3"},
   {t:"Become Friends",s:"When did the painter and the blaster become friends?",p:"Only after the blaster stopped sanding off the painter's fresh coat, and the painter promised not to paint the blaster's respirator shut.",a:"album-jobsite-48.mp3"},
   {t:"Next Career Path",s:"What's the blaster's next career path?",p:"Now let's move on to the next career.",a:"album-jobsite-49.mp3"},
   {t:"The Whip",s:"Why did the blaster let the whip whip him?",p:"Because it was the only thing on site that moved faster than the foreman's mouth.",a:"album-jobsite-50.mp3"},
   {t:"The Nozzle Blew",s:"Why did the nozzle blow?",p:"Because it got tired of holding all that pressure while the blaster was taking his sweet time.",a:"album-jobsite-51.mp3"},
   {t:"Subs Over Carriers",s:"Why did the blaster like blasting on subs better than carriers?",p:"Because on a sub there's nowhere to run, so the foreman can't hide from the sand.",a:"album-jobsite-52.mp3"},
   {t:"Eight and Six",s:"Why did one blaster use the eight and the other use the six?",p:"One of them ate all the lunch, the other one just counted to six and quit.",a:"album-jobsite-53.mp3"},
   {t:"Banana Nozzle",s:"Why did the blaster like the banana nozzle?",p:"Because it finally gave him a tool that slips as much as the foreman's promises.",a:"album-jobsite-54.mp3"},
   {t:"The Ninety",s:"Why was the blaster scared of the ninety?",p:"Because ninety sounded like the foreman's final warning before he got sent back in the tank.",a:"album-jobsite-55.mp3"},
   {t:"The Stubby",s:"Why did the blaster keep using the stubby instead of putting the six on?",p:"Because the stubby fit his hand better, and the six just reminded him how many hours the foreman still owed him.",a:"album-jobsite-56.mp3"},
   {t:"Gritty Showdown",s:"What happened when the steel grit met Black Beauty?",p:"They had a gritty showdown, and Black Beauty walked away looking like she'd been through a sandstorm.",a:"album-jobsite-57.mp3"},
   {t:"First Class",s:"What did the first class blaster say to the third class blaster?",p:"He told him, you keep practicing on that rust, and maybe one day you'll earn a real nozzle instead of that toy.",a:"album-jobsite-58.mp3"},
   {t:"Third Class Better",s:"What happened when everybody seen the third class was better than the first class blasters?",p:"The first class tried to claim seniority, but the third class was already done with the job and sipping coffee.",a:"album-jobsite-59.mp3"},
   {t:"Duck Behind the Wall",s:"Where did the painter go when the blaster started blasting?",p:"He ducked behind the nearest wall and pretended he was part of the paint job.",a:"album-jobsite-60.mp3"},
   {t:"Realize to Be One",s:"When did the painter and the blaster realize to be one?",p:"When they both got covered in the same dust and couldn't tell who was painting and who was blasting anymore.",a:"album-jobsite-61.mp3"},
   {t:"Fire Watch, Hole Watch",s:"Why did fire watch and hole watch start an argument?",p:"The fire watch said he was hot stuff, and the hole watch said he was deeper, and they argued until the foreman told them both to cool it.",a:"album-jobsite-62.mp3"},
   {t:"Skinny and Fat",s:"Why did the skinny blaster always get into it with the fatter blaster?",p:"Because the skinny one kept saying he could fit through the hole faster, and the fatter one said he'd just blast a bigger hole.",a:"album-jobsite-63.mp3"},
   {t:"Buried Paycheck",s:"What did the blaster find in the pile of sand?",p:"He dug up the foreman's paycheck, buried in the sand because even the sand didn't want to pay him.",a:"album-jobsite-64.mp3"},
   {t:"Painter and Welder",s:"Why did the painter and the welder figure out they liked each other?",p:"Because the welder finally found someone who could cover up his sparks, and the painter found someone who could heat things up without ruining the paint.",a:"album-jobsite-65.mp3"},
   {t:"Every Break Room",s:"Once those guys hear a blaster joke on break,",p:"they're passing it around faster than the foreman passes out overtime.",a:"album-jobsite-66.mp3"},
   {t:"Dismukes Out of Nowhere",s:"Why do people see Dismukes come out of nowhere?",p:"Because the foreman blinked and suddenly there was a whole recruiting company standing where the paint fumes were.",a:"album-jobsite-67.mp3"},
   {t:"The Long Lunch Line",s:"Why did the painter stand in the longest lunch line on the yard?",p:"He said any line that slow had to be headed somewhere with per diem at the end of it.",a:"album-jobsite-68.mp3"},
   {t:"Grease Pencil Gold",s:"Why did the welder guard his grease pencil like it was gold?",p:"Because it's the only thing on the ship that can write a straight line without a foreman standing over it.",a:"album-jobsite-69.mp3"},
   {t:"Hood Up, Coffee Check",s:"Why did the blaster flip his hood up between passes?",p:"To check if the foreman's coffee was still full — if it was, he still had time for one more pass before the next speech.",a:"album-jobsite-70.mp3"}
  ]},
 {key:"daddy",icon:"👨",name:"DADDY JOKES",grad:"linear-gradient(135deg,#0a2452,#2979FF 60%,#00E5FF)",tag:"Straight off the porch. Every daddy who ever lived is in one of these.",
  jokes:[
   {t:"Money Trees",s:"My daddy said money doesn't grow on trees.",p:"Then he planted a garden and charged the neighbors for tomatoes.",a:"album-daddy-01.mp3"},
   {t:"Duct Tape and a Look",s:"My daddy could fix anything with duct tape and a look.",p:"The look did most of the work.",a:"album-daddy-02.mp3"},
   {t:"Resting His Eyes",s:"My daddy said, 'I'm not sleeping, I'm resting my eyes.'",p:"He was snoring in surround sound.",a:"album-daddy-03.mp3"},
   {t:"Two Settings",s:"My daddy's grill had two settings: raw and charcoal.",p:"We ate a lot of charcoal and called it flavor.",a:"album-daddy-04.mp3"},
   {t:"Never Needed GPS",s:"My daddy never needed a GPS.",p:"He'd rather be lost for two hours than wrong for two seconds.",a:"album-daddy-05.mp3"},
   {t:"Ask Your Mother",s:"My daddy said, 'Ask your mother.' Mama said, 'Ask your father.'",p:"I'm grown now and the question is STILL open.",a:"album-daddy-06.mp3"},
   {t:"Raised in a Barn",s:"My daddy could hear a screen door slam from three rooms away:",p:"'Were you raised in a barn?' Sir… you built the barn.",a:"album-daddy-07.mp3"},
   {t:"The Ladder Speech",s:"My daddy gave me a whole speech about ladder safety.",p:"He said it was a step-by-step talk, and he wasn't going to rung it by me twice.",a:"album-daddy-08.mp3"},
   {t:"Punchline Savings",s:"I told my daddy I opened a bank account for my jokes.",p:"He said, 'Good — those punchlines need all the interest they can get.'",a:"album-daddy-09.mp3"},
   {t:"The Thermostat Treaty",s:"In my daddy's house, the thermostat was guarded better than the good snacks.",p:"You could touch it — once. Then you lived outside with the dog, who also touched it once.",a:"album-daddy-10.mp3"},
   {t:"Half Off",s:"My daddy loves a sale so much,",p:"he bought shoes two sizes too small because they were half off. Said his feet would grow into the savings.",a:"album-daddy-11.mp3"},
   {t:"Precision Instrument",s:"My daddy called the TV remote a precision instrument.",p:"Then he fixed the TV by smacking it. Precision, apparently, is all in the wrist.",a:"album-daddy-12.mp3"},
   {t:"The Growing Fish",s:"Every fish my daddy ever caught grows two inches a year.",p:"By now that minnow needs its own zip code.",a:"album-daddy-13.mp3"},
   {t:"The Borrowed Wrench",s:"My daddy lent out his favorite wrench one time.",p:"He still tells the story like he lost a member of the family — and checks the driveway every time that neighbor drives by.",a:"album-daddy-14.mp3"}
  ]}
];
var ALBUM_BY_KEY={};
ALBUMS.forEach(function(a){ ALBUM_BY_KEY[a.key]=a; });
ALBUM_BY_KEY.openmic={key:"openmic",icon:"🎤",name:"OPEN MIC",grad:"linear-gradient(135deg,#3a2b00,#FFEA00 60%,#39FF14)"};

/* ---------- styles (own jk- names; the shelf frame classes are
   the room's own, reused so the albums sit like shelves) ---------- */
var css=document.createElement("style");
css.textContent=
".jkcard{flex:0 0 158px;width:158px;scroll-snap-align:start;background:#101010;border:2px solid #2c2c2c;border-radius:14px;overflow:hidden;text-align:left;padding:0;cursor:pointer;font-family:inherit;color:#fff}"
+".jkcard:active{transform:translateY(2px)}"
+".jkcover{height:96px;display:flex;align-items:center;justify-content:center;font-size:46px}"
+".jkbody{padding:8px 10px 10px}"
+".jktitle{font-weight:800;font-size:14.5px;line-height:1.25;margin:0 0 4px}"
+".jktease{font-size:12.5px;color:#bbb;line-height:1.35;margin:0 0 8px;min-height:34px}"
+".jkby{font-size:11.5px;color:#8fd07a;line-height:1.3;margin:0 0 8px}"
+".jkread{display:inline-block;background:#39FF14;color:#000;font-weight:800;font-size:13px;border-radius:999px;padding:7px 14px}"
+".jkplay{display:block;width:100%;background:#39FF14;color:#000;font-weight:900;font-size:15.5px;border:0;border-radius:10px;padding:13px 8px;cursor:pointer;font-family:inherit}"
+".jkplay.playing{background:#FF6A00}"
+".jkplay:active{transform:translateY(2px)}"
+".jkstage{background:#0d0d0d;border:2px solid #39FF14;border-radius:16px;padding:16px;margin:6px 0 4px;box-shadow:0 0 18px rgba(57,255,20,.18)}"
+".jkkick{color:#39FF14;font-weight:800;font-size:12.5px;letter-spacing:.08em;margin:0 0 6px}"
+".jksetup{font-size:20px;font-weight:800;line-height:1.35;margin:0 0 8px}"
+".jkpunch{font-size:18px;line-height:1.4;margin:0 0 10px;color:#FFE95C}"
+".jkbtn{background:#39FF14;color:#000;border:0;border-radius:999px;font-weight:800;font-size:15px;padding:12px 20px;cursor:pointer;font-family:inherit}"
+".jkbtn.ghost{background:#1c1c1c;color:#fff;border:2px solid #3a3a3a}"
+".jkbtn:active{transform:translateY(2px)}"
+".jkdotd{background:linear-gradient(135deg,#122a08,#1d4d0e 55%,#39FF14);border-radius:16px;padding:16px;margin:10px 0 4px;color:#fff}"
+".jkmicrec{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:8px 0}"
+".jkrecitem{background:#101010;border:2px solid #2c2c2c;border-radius:12px;padding:10px;margin:0 0 10px}"
+".jkdel{background:#1c1c1c;color:#ff8080;border:2px solid #3a3a3a;border-radius:999px;font-weight:800;padding:8px 14px;cursor:pointer;font-family:inherit}"
+".jkinput{display:block;width:100%;box-sizing:border-box;background:#161616;color:#fff;border:2px solid #3a3a3a;border-radius:10px;padding:11px 12px;font-size:15px;font-family:inherit;margin:0 0 8px}"
+".jkcrewlab{color:#39FF14;font-weight:800;font-size:12.5px;letter-spacing:.06em;margin:12px 0 6px}"
+".jksignin{display:inline-block;background:#39FF14;color:#000;font-weight:800;font-size:14px;border-radius:999px;padding:10px 18px;text-decoration:none}";
document.head.appendChild(css);

function el(tag,cls,text){var e=document.createElement(tag); if(cls)e.className=cls; if(text!=null)e.textContent=text; return e;}
function fmtDate(ts){
 var d=new Date(ts);
 return d.toLocaleDateString()+" · "+d.toLocaleTimeString([], {hour:"numeric",minute:"2-digit"});
}

/* ---------- DD'S VOICE — the seeded jokes play out loud ----------
   One module-owned audio element for every seeded clip (the same
   road the Open Mic recordings play on). Pressing play on the
   joke that is already sounding pauses it; pressing a different
   joke hands the voice over. The button that owns the sound
   wears the PAUSE face; when the clip ends, its face resets. */
var jkAudio=null, jkCurSrc=null, jkCurBtn=null;
function jkBtnFace(btn,state){
 if(!btn)return;
 if(state==="playing"){ btn.textContent="⏸ PAUSE THE JOKE"; btn.classList.add("playing"); }
 else{ btn.textContent="▶ PLAY THE JOKE"; btn.classList.remove("playing"); }
}

/* ---------- THE SHADE WIRE — one publish road for every joke ----------
   jkMS is the single session descriptor for whichever joke is live
   right now; the MediaSession handlers are registered once per
   publish and always read jkMS, so a finished joke's buttons can
   never drive the next one. Artwork is the cast picture (him + DD
   + the dog) — the same default the library publishes. */
var JK_CAST_ART="https://dismukesrecruiting.com/assets/site/dd-cast-1024.jpg";
var jkMS=null;
var jkSharedPlayers=[]; /* {r,au} — crew recordings, render order */
function jkPublish(o){
 jkMS=o;
 if(!("mediaSession" in navigator))return;
 try{
  navigator.mediaSession.metadata=new MediaMetadata({
   title:o.title||"Untitled joke",
   artist:o.artist||"DD Joke Albums",
   album:o.album||"DD Joke Albums",
   artwork:[{src:JK_CAST_ART,sizes:"1024x1024",type:"image/jpeg"}]
  });
 }catch(e){}
 var ms=navigator.mediaSession;
 function setH(action,fn){ try{ ms.setActionHandler(action,fn); }catch(e){} }
 setH("play",function(){ if(jkMS&&jkMS.play)jkMS.play(); });
 setH("pause",function(){ if(jkMS&&jkMS.pause)jkMS.pause(); });
 setH("previoustrack",o.prev?function(){ if(jkMS&&jkMS.prev)jkMS.prev(); }:null);
 setH("nexttrack",o.next?function(){ if(jkMS&&jkMS.next)jkMS.next(); }:null);
 jkSyncState();
}
function jkSyncState(){
 if(!jkMS||!("mediaSession" in navigator))return;
 try{ navigator.mediaSession.playbackState=jkMS.isPlaying()?"playing":"paused"; }catch(e){}
 var au=jkMS.el;
 if(au&&("setPositionState" in navigator.mediaSession)){
  var d=au.duration;
  if(isFinite(d)&&d>0){
   try{ navigator.mediaSession.setPositionState({duration:d,position:Math.min(au.currentTime||0,d),playbackRate:au.playbackRate||1}); }catch(e){}
  }
 }
}
/* Loose <audio> players (crew + mic recordings) report their state
   through the same sync — jkMS.isPlaying() is the only truth read. */
function jkWatch(au){
 au.addEventListener("pause",function(){ jkSyncState(); });
 au.addEventListener("ended",function(){ jkSyncState(); });
 au.addEventListener("timeupdate",function(){ if(jkMS&&jkMS.el===au)jkSyncState(); });
}
function jkPauseShared(){
 for(var i=0;i<jkSharedPlayers.length;i++){
  var p=jkSharedPlayers[i];
  if(p&&p.au&&!p.au.paused)p.au.pause();
 }
}

/* ---------- seeded album clips on the shade ---------- */
var jkCur=null; /* {albumKey,idx,btn} — the clip context that's live */
function jkPublishClip(){
 if(!jkCur||!jkAudio)return;
 var a=ALBUM_BY_KEY[jkCur.albumKey]; if(!a)return;
 var j=a.jokes[jkCur.idx]; if(!j)return;
 jkPublish({
  title:j.t||"Untitled joke",
  artist:a.icon+" "+a.name+" — DD Joke Albums",
  album:"DD Joke Albums",
  el:jkAudio,
  isPlaying:function(){ return !!jkAudio&&!jkAudio.paused&&!jkAudio.ended; },
  play:function(){ if(!jkAudio)return; var pr=jkAudio.play(); if(pr&&pr.catch)pr.catch(function(){}); if(jkCur)jkBtnFace(jkCur.btn,"playing"); },
  pause:function(){ if(jkAudio)jkAudio.pause(); },
  next:function(){ jkStepClip(1); },
  prev:function(){ jkStepClip(-1); }
 });
}
function jkStepClip(dir){
 if(!jkCur)return;
 var a=ALBUM_BY_KEY[jkCur.albumKey]; if(!a||!a.jokes.length)return;
 var n=(jkCur.idx+dir+a.jokes.length)%a.jokes.length;
 showJoke(a,n,false);
 jkStartClip(jkCur.albumKey,n,btnPlay2);
}
function jkEnsureAudio(){
 if(jkAudio)return;
 jkAudio=new Audio(); jkAudio.preload="auto";
 jkAudio.addEventListener("ended",function(){ if(jkCurBtn)jkBtnFace(jkCurBtn,""); jkCurBtn=null; jkCurSrc=null; jkSyncState(); });
 jkAudio.addEventListener("pause",function(){ if(jkCurBtn&&jkAudio&&jkAudio.currentTime>0&&!jkAudio.ended)jkBtnFace(jkCurBtn,""); jkSyncState(); });
 jkAudio.addEventListener("play",function(){ jkPublishClip(); });
 jkAudio.addEventListener("timeupdate",function(){ if(jkMS&&jkMS.el===jkAudio)jkSyncState(); });
}
function jkStartClip(albumKey,idx,btn){
 var a=ALBUM_BY_KEY[albumKey]; if(!a)return;
 var j=a.jokes[idx]; if(!j||!j.a)return;
 var src="/assets/audio/"+j.a;
 jkEnsureAudio();
 if(jkCurBtn&&jkCurBtn!==btn)jkBtnFace(jkCurBtn,"");
 if(jkCurSrc!==src){ jkAudio.src=src; jkCurSrc=src; }
 jkCur={albumKey:albumKey,idx:idx,btn:btn};
 jkCurBtn=btn; jkBtnFace(btn,"playing");
 jkPauseShared();
 var pr=jkAudio.play();
 if(pr&&pr.catch)pr.catch(function(){ jkBtnFace(btn,""); });
}
function jkPlayClip(albumKey,idx,btn){
 var a=ALBUM_BY_KEY[albumKey]; if(!a)return;
 var j=a.jokes[idx]; if(!j||!j.a)return;
 var src="/assets/audio/"+j.a;
 jkEnsureAudio();
 if(jkCurSrc===src&&!jkAudio.paused){
  if(jkCurBtn&&jkCurBtn!==btn)jkBtnFace(jkCurBtn,"");
  jkAudio.pause(); jkBtnFace(btn,""); jkCurBtn=btn; return;
 }
 jkStartClip(albumKey,idx,btn);
}
window.__jkPlayClip=jkPlayClip;
window.__jkAudioState=function(){ return jkAudio?{src:jkCurSrc,ct:jkAudio.currentTime,dur:jkAudio.duration,paused:jkAudio.paused,rs:jkAudio.readyState}:null; };

/* ---------- the stage: where a tapped joke lands ---------- */
var stage=el("div","jkstage"); stage.id="jkStage"; stage.style.display="none";
var stKick=el("p","jkkick"), stSetup=el("p","jksetup"), stPunch=el("p","jkpunch");
var stBtns=el("div");
var btnPlay2=el("button","jkbtn","▶ PLAY THE JOKE"); btnPlay2.type="button"; btnPlay2.style.marginRight="8px";
var btnPunch=el("button","jkbtn","👊 DEAL THE PUNCHLINE"); btnPunch.type="button";
var btnNext=el("button","jkbtn ghost","⏭ NEXT JOKE"); btnNext.type="button"; btnNext.style.marginLeft="8px";
stBtns.appendChild(btnPlay2); stBtns.appendChild(btnPunch); stBtns.appendChild(btnNext);
btnPlay2.addEventListener("click",function(){
 if(!cur.album||!cur.album.key)return;
 jkPlayClip(cur.album.key,cur.idx,btnPlay2);
});
stage.appendChild(stKick); stage.appendChild(stSetup); stage.appendChild(stPunch); stage.appendChild(stBtns);
var cur={album:null,idx:0};
function showJoke(album,idx,scroll){
 cur={album:album,idx:idx};
 var j=album.jokes[idx];
 stage.style.display="block";
 stKick.textContent=album.icon+" "+album.name+" · JOKE "+(idx+1)+" OF "+album.jokes.length;
 stSetup.textContent=j.s;
 var stSrc=(album.key&&j.a)?("/assets/audio/"+j.a):null;
 btnPlay2.style.display=stSrc?"":"none";
 if(stSrc&&jkAudio&&jkCurSrc===stSrc&&!jkAudio.paused){ jkBtnFace(btnPlay2,"playing"); jkCurBtn=btnPlay2; }
 else jkBtnFace(btnPlay2,"");
 stPunch.textContent=""; stPunch.style.display="none";
 btnPunch.style.display=""; btnPunch.textContent="👊 DEAL THE PUNCHLINE";
 btnNext.textContent=(idx+1<album.jokes.length)?"⏭ NEXT JOKE":"⏭ BACK TO THE TOP";
 if(scroll)stage.scrollIntoView({behavior:"smooth",block:"center"});
}
btnPunch.addEventListener("click",function(){
 if(!cur.album)return;
 stPunch.textContent=cur.album.jokes[cur.idx].p;
 stPunch.style.display="block";
 btnPunch.style.display="none";
});
btnNext.addEventListener("click",function(){
 if(!cur.album)return;
 var n=(cur.idx+1)%cur.album.jokes.length;
 showJoke(cur.album,n,true);
});

/* ---------- section head ---------- */
var h2=el("h2",null,"😂 The joke albums"); h2.id="jokesH";
var intro=el("p","small","Comedy sits on the shelves right beside the songs — every kind of joke gets its own album. And every joke TALKS: press ▶ PLAY THE JOKE and DD tells it out loud — setup, a beat, then the punchline — in his own voice, same as the 13 DD joke clips riding the DD'S VOICE shelf. Tap a card and the joke lands on the stage too, words and all. No robot voices here, ever — that's DD or it's nobody.");
box.appendChild(h2); box.appendChild(intro);

/* ---------- JOKE OF THE DAY (deterministic by date) ---------- */
var pool=[];
ALBUMS.forEach(function(a){ a.jokes.forEach(function(j){ pool.push({album:a,joke:j}); }); });
var dayNum=Math.floor(Date.now()/86400000);
var today=pool[dayNum%pool.length];
var dotd=el("div","jkdotd");
dotd.appendChild(el("p","jkkick","☀️ JOKE OF THE DAY · "+today.album.icon+" "+today.album.name));
var dSetup=el("p","jksetup",today.joke.s);
var dPunch=el("p","jkpunch",today.joke.p); dPunch.style.display="none";
var dPlay=el("button","jkbtn","▶ PLAY THE JOKE"); dPlay.type="button"; dPlay.style.marginRight="8px";
dPlay.addEventListener("click",function(){ jkPlayClip(today.album.key,today.album.jokes.indexOf(today.joke),dPlay); });
var dBtn=el("button","jkbtn","👊 DEAL THE PUNCHLINE"); dBtn.type="button";
dBtn.addEventListener("click",function(){ dPunch.style.display="block"; dBtn.style.display="none"; });
dotd.appendChild(dSetup); dotd.appendChild(dPunch); dotd.appendChild(dPlay); dotd.appendChild(dBtn);
dotd.appendChild(el("p","small","One fresh joke every morning — this morning on your way to work: tell your boss this one. Come back tomorrow, it's a different one."));
box.appendChild(dotd);

box.appendChild(stage);

/* ---------- the seeded album shelves ----------
   albumViews keeps a handle on each shelf so the shared layer
   can hang crew drops on the same shelf: text jokes join the
   card row, audio jokes land in the box under the row. */
var albumViews={};
ALBUMS.forEach(function(a){
 var wrap=el("div","shelfblock"); wrap.id="jokeshelf-"+a.key;
 var head=el("div","shelfheadrow");
 var h=el("h3","shelfhead");
 h.appendChild(document.createTextNode(a.icon+" "+a.name+" "));
 var cnt=el("span","cnt",a.jokes.length+" jokes"); h.appendChild(cnt);
 head.appendChild(h);
 var start=el("button","shelfplay","▶ START"); start.type="button";
 start.setAttribute("aria-label","Start the album: "+a.name);
 start.addEventListener("click",function(){ showJoke(a,0,true); });
 head.appendChild(start);
 wrap.appendChild(head);
 wrap.appendChild(el("p","small",a.tag));
 var row=el("div","shelfrow");
 a.jokes.forEach(function(j,idx){
  var card=el("div","jkcard"); card.setAttribute("role","button"); card.setAttribute("tabindex","0");
  card.setAttribute("aria-label","Joke: "+j.t+" — press play to hear DD tell it, or tap for the stage");
  var cover=el("div","jkcover",a.icon); cover.style.background=a.grad;
  var body=el("div","jkbody");
  body.appendChild(el("p","jktitle",j.t));
  body.appendChild(el("p","jktease",j.s));
  var play=el("button","jkplay","▶ PLAY THE JOKE"); play.type="button";
  play.setAttribute("aria-label","Play the joke out loud in DD's voice: "+j.t);
  play.addEventListener("click",function(ev){ ev.stopPropagation(); jkPlayClip(a.key,idx,play); });
  body.appendChild(play);
  card.appendChild(cover); card.appendChild(body);
  card.addEventListener("click",function(){ showJoke(a,idx,true); });
  card.addEventListener("keydown",function(ev){ if(ev.key==="Enter"||ev.key===" "){ ev.preventDefault(); showJoke(a,idx,true); } });
  row.appendChild(card);
 });
 wrap.appendChild(row);
 var sharedBox=el("div"); sharedBox.id="jkshared-"+a.key;
 wrap.appendChild(sharedBox);
 albumViews[a.key]={album:a,wrap:wrap,row:row,cnt:cnt,sharedBox:sharedBox};
 box.appendChild(wrap);
});

/* ---------- DROP A TEXT JOKE — type one into any album ----------
   Signed in + shared shelf on: it posts for everybody.
   Anything else: it saves on this phone and says so. */
var dropWrap=el("div","shelfblock"); dropWrap.id="jokeshelf-drop";
var dHead=el("div","shelfheadrow");
var dh=el("h3","shelfhead"); dh.appendChild(document.createTextNode("✍️ DROP A TEXT JOKE"));
dHead.appendChild(dh); dropWrap.appendChild(dHead);
var dropState=el("p","small","The shared shelf isn't switched on yet — typed jokes save on this phone till it opens.");
dropWrap.appendChild(dropState);
var dropGuest=el("p"); dropGuest.style.display="none";
var dropSignin=el("a","jksignin","🔑 SIGN IN TO DROP A JOKE"); dropSignin.href="/network/";
dropGuest.appendChild(dropSignin);
dropGuest.appendChild(el("span","small"," — looking is free for everybody; dropping a joke takes a sign-in so the room knows who told it."));
dropWrap.appendChild(dropGuest);
var dropForm=el("div");
var dropAlbumSel=document.createElement("select");
dropAlbumSel.className="jkinput"; dropAlbumSel.setAttribute("aria-label","Pick the album");
[["yomama","🤣 YO MAMA"],["jobsite","🔨 JOB SITE"],["daddy","👨 DADDY JOKES"],["openmic","🎤 OPEN MIC"]].forEach(function(o){
 var op=document.createElement("option"); op.value=o[0]; op.textContent=o[1]; dropAlbumSel.appendChild(op);
});
dropForm.appendChild(dropAlbumSel);
var dropTitle=document.createElement("input");
dropTitle.className="jkinput"; dropTitle.type="text"; dropTitle.autocomplete="off";
dropTitle.placeholder="Name your joke…"; dropTitle.setAttribute("aria-label","Name your joke");
dropForm.appendChild(dropTitle);
var dropSetup=document.createElement("input");
dropSetup.className="jkinput"; dropSetup.type="text"; dropSetup.autocomplete="off";
dropSetup.placeholder="The setup — the first part…"; dropSetup.setAttribute("aria-label","The setup");
dropForm.appendChild(dropSetup);
var dropPunch=document.createElement("input");
dropPunch.className="jkinput"; dropPunch.type="text"; dropPunch.autocomplete="off";
dropPunch.placeholder="The punchline — the part that lands…"; dropPunch.setAttribute("aria-label","The punchline");
dropForm.appendChild(dropPunch);
var dropRow=el("div","jkmicrec");
var btnDrop=el("button","jkbtn","📣 DROP IT"); btnDrop.type="button";
var dropMsg=el("span","small","");
dropRow.appendChild(btnDrop); dropRow.appendChild(dropMsg);
dropForm.appendChild(dropRow);
dropWrap.appendChild(dropForm);
var dropLocal=el("div"); dropWrap.appendChild(dropLocal);
box.appendChild(dropWrap);

/* on-this-phone text jokes (the honest fallback shelf) */
var TDBN="dd-joke-text", tdb=null;
function tidb(cb){
 if(tdb){cb(tdb); return;}
 var rq=indexedDB.open(TDBN,1);
 rq.onupgradeneeded=function(){ rq.result.createObjectStore("jokes",{keyPath:"id",autoIncrement:true}); };
 rq.onsuccess=function(){ tdb=rq.result; cb(tdb); };
 rq.onerror=function(){ dropMsg.textContent="This phone wouldn't open its save box — that joke can't save here."; };
}
function renderLocalText(){
 tidb(function(d){
  var rq=d.transaction("jokes","readonly").objectStore("jokes").getAll();
  rq.onsuccess=function(){
   var items=rq.result||[];
   dropLocal.innerHTML="";
   if(!items.length)return;
   dropLocal.appendChild(el("p","jkcrewlab","📱 ON THIS PHONE — only you see these"));
   items.slice().reverse().forEach(function(it){
    var a=ALBUM_BY_KEY[it.album]||ALBUM_BY_KEY.openmic;
    var card=el("div","jkrecitem");
    card.appendChild(el("p","jktitle",a.icon+" "+(it.title||"Untitled joke")));
    card.appendChild(el("p","jktease",it.setup));
    card.appendChild(el("p","small",a.name+" · "+fmtDate(it.ts)+" · saved on this phone"));
    var del=el("button","jkdel","🗑 TAKE IT OUT"); del.type="button";
    del.addEventListener("click",function(){
     tidb(function(d2){
      d2.transaction("jokes","readwrite").objectStore("jokes").delete(it.id);
      setTimeout(renderLocalText,150);
     });
    });
    card.appendChild(del);
    dropLocal.appendChild(card);
   });
  };
 });
}
function saveLocalText(title,album,setup,punch){
 tidb(function(d){
  d.transaction("jokes","readwrite").objectStore("jokes").add({title:title,album:album,setup:setup,punchline:punch,ts:Date.now()});
  setTimeout(renderLocalText,150);
 });
}
btnDrop.addEventListener("click",function(){
 var title=(dropTitle.value||"").trim()||"Untitled joke";
 var setup=(dropSetup.value||"").trim();
 var punch=(dropPunch.value||"").trim();
 var album=dropAlbumSel.value;
 if(!setup||!punch){ dropMsg.textContent="It needs a setup AND a punchline — a joke with no landing doesn't fly."; return; }
 if(jkOn&&jkSession){
  btnDrop.disabled=true; dropMsg.textContent="Dropping it on the shared shelf…";
  jkPostText(title,album,setup,punch).then(function(ok){
   btnDrop.disabled=false;
   if(ok){
    dropTitle.value=""; dropSetup.value=""; dropPunch.value="";
    dropMsg.textContent="Posted! “"+title+"” is on the shelf — everybody in the room can read it now.";
    jkLoadShared();
   }else{
    saveLocalText(title,album,setup,punch);
    dropMsg.textContent="The shared shelf hiccuped — saved on this phone instead. Only you can see it here.";
   }
  });
 }else{
  saveLocalText(title,album,setup,punch);
  dropMsg.textContent=jkOn
   ? "Saved on this phone — sign in and the next one goes up for everybody."
   : "Saved on this phone — the shared shelf isn't switched on yet, so it waits here with you.";
 }
});

/* ---------- OPEN MIC — the shared album anybody can tell into ----------
   Signed in + shared shelf on: the recording posts to the album
   you pick and everybody hears it. Anything else: it saves ON
   THIS PHONE ONLY (IndexedDB) and plays right here — the shelf
   says which road it took, every time. */
var micWrap=el("div","shelfblock"); micWrap.id="jokeshelf-openmic";
var mHead=el("div","shelfheadrow");
var mh=el("h3","shelfhead"); mh.appendChild(document.createTextNode("🎤 OPEN MIC "));
var mCnt=el("span","cnt","0 jokes"); mh.appendChild(mCnt);
mHead.appendChild(mh); micWrap.appendChild(mHead);
var micIntro=el("p","small","The shared album — anybody can step up and tell one. Record your joke right here, name it, and it saves into the album. Straight talk: tonight your jokes save ON THIS PHONE ONLY and play right here — nobody else can hear them yet. The shared shelf is built and waiting on its back door to be switched on; your jokes wait on this phone till it opens.");
micWrap.appendChild(micIntro);
var nameIn=document.createElement("input");
nameIn.className="txt"; nameIn.type="text"; nameIn.autocomplete="off";
nameIn.placeholder="Name your joke…"; nameIn.setAttribute("aria-label","Name your joke");
micWrap.appendChild(nameIn);
var micAlbumRow=el("p"); micAlbumRow.style.display="none";
micAlbumRow.appendChild(el("span","small","Put it in: "));
var micAlbumSel=document.createElement("select");
micAlbumSel.className="jkinput"; micAlbumSel.style.display="inline-block"; micAlbumSel.style.width="auto";
micAlbumSel.setAttribute("aria-label","Pick the album for this recording");
[["openmic","🎤 OPEN MIC"],["yomama","🤣 YO MAMA"],["jobsite","🔨 JOB SITE"],["daddy","👨 DADDY JOKES"]].forEach(function(o){
 var op=document.createElement("option"); op.value=o[0]; op.textContent=o[1]; micAlbumSel.appendChild(op);
});
micAlbumRow.appendChild(micAlbumSel);
micWrap.appendChild(micAlbumRow);
var recRow=el("div","jkmicrec");
var btnRec=el("button","jkbtn","🎤 RECORD MY JOKE"); btnRec.type="button";
var recState=el("span","small","Up to a minute. Tap record, tell it like you'd tell the crew.");
recRow.appendChild(btnRec); recRow.appendChild(recState);
micWrap.appendChild(recRow);
var micShared=el("div"); micWrap.appendChild(micShared);
var micLocalLab=el("p","jkcrewlab","📱 ON THIS PHONE"); micLocalLab.style.display="none";
micWrap.appendChild(micLocalLab);
var micList=el("div"); micWrap.appendChild(micList);
box.appendChild(micWrap);

var DBN="dd-joke-mic", db=null, mediaRec=null, chunks=[], recTimer=null, recSecs=0;
function idb(cb){
 if(db){cb(db); return;}
 var rq=indexedDB.open(DBN,1);
 rq.onupgradeneeded=function(){ rq.result.createObjectStore("jokes",{keyPath:"id",autoIncrement:true}); };
 rq.onsuccess=function(){ db=rq.result; cb(db); };
 rq.onerror=function(){ recState.textContent="This phone wouldn't open its save box — your joke can't save here."; };
}
function renderMic(){
 idb(function(d){
  var rq=d.transaction("jokes","readonly").objectStore("jokes").getAll();
  rq.onsuccess=function(){
   var items=rq.result||[];
   mCnt.textContent=items.length+" joke"+(items.length===1?"":"s");
   micList.innerHTML="";
   micLocalLab.style.display=items.length?"":"none";
   if(!items.length){
    micList.appendChild(el("p","small","No jokes told yet on this phone. Be the first — the mic is warm."));
    return;
   }
   items.slice().reverse().forEach(function(it){
    var card=el("div","jkrecitem");
    card.appendChild(el("p","jktitle","🎤 "+(it.name||"Untitled joke")));
    card.appendChild(el("p","small",fmtDate(it.ts)+" · saved on this phone"));
    var au=document.createElement("audio");
    au.controls=true; au.style.width="100%"; au.preload="metadata";
    au.src=URL.createObjectURL(it.blob);
    jkWatch(au);
    au.addEventListener("play",function(){
     if(jkAudio&&!jkAudio.paused)jkAudio.pause();
     jkPauseShared();
     jkPublish({
      title:it.name||"Untitled joke",
      artist:"🎤 OPEN MIC — saved on this phone",
      album:"DD Joke Albums",
      el:au,
      isPlaying:function(){ return !au.paused&&!au.ended; },
      play:function(){ var pr=au.play(); if(pr&&pr.catch)pr.catch(function(){}); },
      pause:function(){ au.pause(); },
      next:null,
      prev:null
     });
    });
    card.appendChild(au);
    var del=el("button","jkdel","🗑 TAKE IT OUT"); del.type="button";
    del.addEventListener("click",function(){
     idb(function(d2){
      d2.transaction("jokes","readwrite").objectStore("jokes").delete(it.id);
      setTimeout(renderMic,150);
     });
    });
    card.appendChild(del);
    micList.appendChild(card);
   });
  };
 });
}
function saveLocalAudio(nm,blob){
 idb(function(d){
  d.transaction("jokes","readwrite").objectStore("jokes").add({name:nm,blob:blob,ts:Date.now()});
  nameIn.value="";
  setTimeout(renderMic,150);
 });
}
function stopRec(saveIt){
 if(recTimer){clearInterval(recTimer); recTimer=null;}
 if(mediaRec&&mediaRec.state!=="inactive"){ mediaRec._save=saveIt; try{mediaRec.stop();}catch(e){} }
 btnRec.textContent="🎤 RECORD MY JOKE";
}
btnRec.addEventListener("click",function(){
 if(mediaRec&&mediaRec.state==="recording"){ stopRec(true); return; }
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||typeof MediaRecorder==="undefined"){
  recState.textContent="This phone's browser can't record here — the mic door is closed on this one. CAN'T TELL it a joke tonight.";
  return;
 }
 navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
  chunks=[];
  try{ mediaRec=new MediaRecorder(stream); }
  catch(e){ recState.textContent="The recorder wouldn't start on this phone."; stream.getTracks().forEach(function(t){t.stop();}); return; }
  mediaRec.ondataavailable=function(ev){ if(ev.data&&ev.data.size)chunks.push(ev.data); };
  mediaRec.onstop=function(){
   stream.getTracks().forEach(function(t){t.stop();});
   if(!mediaRec._save)return;
   var blob=new Blob(chunks,{type:mediaRec.mimeType||"audio/webm"});
   var nm=(nameIn.value||"").trim()||"Untitled joke";
   var album=micAlbumSel.value||"openmic";
   if(jkOn&&jkSession){
    recState.textContent="Sending “"+nm+"” to the shared shelf…";
    jkPostAudio(nm,album,blob).then(function(ok){
     if(ok){
      nameIn.value="";
      recState.textContent="Posted! “"+nm+"” is on the shared shelf — everybody in the room can hear it.";
      jkLoadShared();
     }else{
      saveLocalAudio(nm,blob);
      recState.textContent="The shared shelf hiccuped — “"+nm+"” saved on this phone instead. Only you can hear it here.";
     }
    });
   }else{
    saveLocalAudio(nm,blob);
    recState.textContent=jkOn
     ? "Saved! “"+nm+"” is on this phone — sign in and the next one goes up for everybody."
     : "Saved! “"+nm+"” is in the album — on this phone, ready to play.";
   }
  };
  mediaRec.start();
  recSecs=0;
  btnRec.textContent="⏹ STOP & SAVE (0s)";
  recState.textContent="Recording… tell it good.";
  recTimer=setInterval(function(){
   recSecs++;
   btnRec.textContent="⏹ STOP & SAVE ("+recSecs+"s)";
   if(recSecs>=60)stopRec(true);
  },1000);
 }).catch(function(){
  recState.textContent="The mic said no — no joke recorded. Check the phone's mic permission for this site and try again.";
 });
});

/* ---------- THE SHARED SHELF — Supabase rails ----------
   Same house pattern as the voice notes on this page: a lazy
   client on the site's own project, a probe, and an honest
   dormant state until the back door (migration
   202701010114_jokes_shared_shelf.sql) is switched on. The
   session is the Trade Network's own — same origin, same
   storage key — so whoever is signed in over there is signed
   in here, and guests just look. */
var jkDbInst=null, jkOn=false, jkSession=null, jkBooted=false, jkTries=0, jkRows=[];
function jkClient(){
 if(jkDbInst)return jkDbInst;
 try{
  if(window.vnDb){ jkDbInst=window.vnDb; return jkDbInst; }
  if(window.supabase) jkDbInst=window.supabase.createClient(
   "https://wwqorezsjerwpizvindp.supabase.co",
   "sb_publishable_vuMAOZ29DTrQnrQDf9cIhQ_HROeipKu",
   {auth:{flowType:"implicit",persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
 }catch(e){}
 return jkDbInst;
}
function jkAuthorName(){
 var em="";
 try{ em=(localStorage.getItem("dd-network-email")||"").trim(); }catch(e){}
 if(em) return em.split("@")[0];
 if(jkSession&&jkSession.user&&jkSession.user.email) return jkSession.user.email.split("@")[0];
 return "Network member";
}
function jkMine(r){ return !!(jkSession&&jkSession.user&&r.author_id===jkSession.user.id); }
function jkPublicUrl(path){
 var c=jkClient(); if(!c)return "";
 try{ var r=c.storage.from("jokes-audio").getPublicUrl(path); return (r&&r.data&&r.data.publicUrl)||""; }catch(e){ return ""; }
}
function jkPostText(title,album,setup,punch){
 var c=jkClient(); if(!c||!jkSession)return Promise.resolve(false);
 return c.from("jokes_shared").insert({
  album:album, kind:"text", title:title, setup:setup, punchline:punch,
  author_id:jkSession.user.id, author_name:jkAuthorName()
 }).then(function(res){ return !res.error; }).catch(function(){ return false; });
}
function jkPostAudio(title,album,blob){
 var c=jkClient(); if(!c||!jkSession)return Promise.resolve(false);
 var uid=jkSession.user.id;
 var type=blob.type||"audio/webm";
 var ext=type.indexOf("mp4")>=0?"m4a":(type.indexOf("ogg")>=0?"ogg":"webm");
 var uuid=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():("j"+Date.now()+"-"+Math.floor(Math.random()*1e9));
 var path=uid+"/"+uuid+"."+ext;
 return c.storage.from("jokes-audio").upload(path,blob,{contentType:type,upsert:false})
 .then(function(up){
  if(up.error)throw up.error;
  return c.from("jokes_shared").insert({
   album:album, kind:"audio", title:title, audio_path:path,
   author_id:uid, author_name:jkAuthorName()
  }).then(function(res){
   if(res.error){ try{ c.storage.from("jokes-audio").remove([path]); }catch(e){} throw res.error; }
   return true;
  });
 }).catch(function(){ return false; });
}
function jkDeleteShared(r){
 var c=jkClient(); if(!c)return;
 c.from("jokes_shared").delete().eq("id",r.id).then(function(){
  if(r.kind==="audio"&&r.audio_path){ try{ c.storage.from("jokes-audio").remove([r.audio_path]); }catch(e){} }
  jkLoadShared();
 }).catch(function(){});
}
function jkPublishShared(r,au){
 var a=ALBUM_BY_KEY[r.album]||ALBUM_BY_KEY.openmic;
 var idx=-1,i;
 for(i=0;i<jkSharedPlayers.length;i++){ if(jkSharedPlayers[i].au===au){ idx=i; break; } }
 function step(dir){
  if(idx<0||jkSharedPlayers.length<2)return;
  var nx=jkSharedPlayers[(idx+dir+jkSharedPlayers.length)%jkSharedPlayers.length];
  if(!nx||nx.au===au)return;
  au.pause();
  var pr=nx.au.play(); if(pr&&pr.catch)pr.catch(function(){});
 }
 jkPublish({
  title:r.title||"Untitled joke",
  artist:a.icon+" "+a.name+" · FROM THE CREW",
  album:"DD Joke Albums",
  el:au,
  isPlaying:function(){ return !au.paused&&!au.ended; },
  play:function(){ var pr=au.play(); if(pr&&pr.catch)pr.catch(function(){}); },
  pause:function(){ au.pause(); },
  next:jkSharedPlayers.length>1?function(){ step(1); }:null,
  prev:jkSharedPlayers.length>1?function(){ step(-1); }:null
 });
}
function jkAudioItem(r){
 var a=ALBUM_BY_KEY[r.album]||ALBUM_BY_KEY.openmic;
 var card=el("div","jkrecitem");
 card.appendChild(el("p","jktitle",a.icon+" "+(r.title||"Untitled joke")));
 card.appendChild(el("p","small","told by "+(r.author_name||"Network member")+" · "+fmtDate(new Date(r.created_at).getTime())));
 var au=document.createElement("audio");
 au.controls=true; au.style.width="100%"; au.preload="metadata";
 au.src=jkPublicUrl(r.audio_path);
 jkSharedPlayers.push({r:r,au:au});
 jkWatch(au);
 au.addEventListener("play",function(){
  if(jkAudio&&!jkAudio.paused)jkAudio.pause();
  for(var i=0;i<jkSharedPlayers.length;i++){ var p=jkSharedPlayers[i]; if(p&&p.au&&p.au!==au&&!p.au.paused)p.au.pause(); }
  jkPublishShared(r,au);
 });
 card.appendChild(au);
 if(jkMine(r)){
  var del=el("button","jkdel","🗑 TAKE IT OUT"); del.type="button";
  del.addEventListener("click",function(){ jkDeleteShared(r); });
  card.appendChild(del);
 }
 return card;
}
function jkRenderShared(){
 jkSharedPlayers=[];
 ALBUMS.forEach(function(a){
  var v=albumViews[a.key];
  var old=v.row.querySelectorAll(".jkshared-card");
  for(var i=0;i<old.length;i++) old[i].remove();
  v.sharedBox.innerHTML="";
  var rows=jkRows.filter(function(r){ return r.album===a.key; });
  var texts=rows.filter(function(r){ return r.kind==="text"; });
  var audios=rows.filter(function(r){ return r.kind==="audio"; });
  var stageAlbum={icon:a.icon,name:a.name+" · FROM THE CREW",grad:a.grad,
   jokes:texts.map(function(r){ return {t:r.title||"Untitled joke",s:r.setup,p:r.punchline}; })};
  texts.forEach(function(r,idx){
   var card=el("div","jkcard jkshared-card");
   card.setAttribute("role","button");
   card.setAttribute("aria-label","Read the crew joke: "+(r.title||"Untitled joke"));
   var cover=el("div","jkcover",a.icon); cover.style.background=a.grad;
   var body=el("div","jkbody");
   body.appendChild(el("p","jktitle",r.title||"Untitled joke"));
   body.appendChild(el("p","jktease",r.setup));
   body.appendChild(el("p","jkby","by "+(r.author_name||"Network member")));
   body.appendChild(el("span","jkread","▶ READ IT"));
   card.appendChild(cover); card.appendChild(body);
   card.addEventListener("click",function(){ showJoke(stageAlbum,idx,true); });
   if(jkMine(r)){
    var del=el("button","jkdel","🗑"); del.type="button";
    del.setAttribute("aria-label","Take out my joke: "+(r.title||"Untitled joke"));
    del.addEventListener("click",function(ev){ ev.stopPropagation(); jkDeleteShared(r); });
    card.appendChild(del);
   }
   v.row.appendChild(card);
  });
  if(audios.length){
   v.sharedBox.appendChild(el("p","jkcrewlab","📣 FROM THE CREW — told out loud"));
   audios.forEach(function(r){ v.sharedBox.appendChild(jkAudioItem(r)); });
  }
  v.cnt.textContent=a.jokes.length+" jokes"+(rows.length?" · "+rows.length+" from the crew":"");
 });
 /* open mic's shared side */
 micShared.innerHTML="";
 var om=jkRows.filter(function(r){ return r.album==="openmic"; });
 if(om.length){
  micShared.appendChild(el("p","jkcrewlab","🌎 FROM EVERYBODY — the shared shelf"));
  om.forEach(function(r){
   if(r.kind==="audio"){ micShared.appendChild(jkAudioItem(r)); return; }
   var card=el("div","jkrecitem");
   card.appendChild(el("p","jktitle","🎤 "+(r.title||"Untitled joke")));
   card.appendChild(el("p","jksetup",r.setup));
   var pu=el("p","jkpunch",r.punchline); pu.style.display="none";
   var b=el("button","jkbtn","👊 DEAL THE PUNCHLINE"); b.type="button";
   b.addEventListener("click",function(){ pu.style.display="block"; b.style.display="none"; });
   card.appendChild(pu); card.appendChild(b);
   card.appendChild(el("p","small","told by "+(r.author_name||"Network member")+" · "+fmtDate(new Date(r.created_at).getTime())));
   if(jkMine(r)){
    var del=el("button","jkdel","🗑 TAKE IT OUT"); del.type="button";
    del.addEventListener("click",function(){ jkDeleteShared(r); });
    card.appendChild(del);
   }
   micShared.appendChild(card);
  });
 }
}
function jkLoadShared(){
 var c=jkClient(); if(!c||!jkOn)return;
 c.from("jokes_shared").select("*").order("created_at",{ascending:false}).limit(200)
 .then(function(res){ if(!res.error){ jkRows=res.data||[]; jkRenderShared(); } })
 .catch(function(){});
}
function jkApplyState(){
 if(!jkOn){
  dropState.textContent="The shared shelf isn't switched on yet — typed jokes save on this phone till it opens.";
  micIntro.textContent="The shared album — anybody can step up and tell one. Record your joke right here, name it, and it saves into the album. Straight talk: tonight your jokes save ON THIS PHONE ONLY and play right here — nobody else can hear them yet. The shared shelf is built and waiting on its back door to be switched on; your jokes wait on this phone till it opens.";
  dropForm.style.display=""; dropGuest.style.display="none"; micAlbumRow.style.display="none";
  return;
 }
 if(jkSession){
  dropState.textContent="The shared shelf is OPEN — signed in as "+jkAuthorName()+". Your drop lands on its album for everybody.";
  micIntro.textContent="The shared album — record one, name it, pick its album, and it lands on the shelf for everybody in the room. What you already told on this phone stays below, on this phone.";
  dropForm.style.display=""; dropGuest.style.display="none"; micAlbumRow.style.display="";
 }else{
  dropState.textContent="The shared shelf is OPEN — everybody's drops are right on the albums below.";
  micIntro.textContent="The shared album — everybody's jokes land here for the whole room, right below. Looking and listening are free; to drop one of your own, sign in on the Trade Network — until then, recordings save on this phone only.";
  dropForm.style.display="none"; dropGuest.style.display=""; micAlbumRow.style.display="none";
 }
}
function jkBoot(){
 if(jkBooted)return;
 var c=jkClient();
 if(!c){ if(jkTries++<12)setTimeout(jkBoot,1200); return; }
 jkBooted=true;
 c.from("jokes_shared").select("id").limit(1).then(function(res){
  if(res.error){ jkOn=false; jkApplyState(); return; }
  jkOn=true;
  c.auth.getSession().then(function(s){
   jkSession=(s.data&&s.data.session)||null;
   jkApplyState(); jkLoadShared();
  }).catch(function(){ jkApplyState(); jkLoadShared(); });
 }).catch(function(){ jkOn=false; jkApplyState(); });
}
document.addEventListener("DOMContentLoaded",jkBoot);
window.addEventListener("load",jkBoot);
setTimeout(jkBoot,2500);

renderMic();
renderLocalText();
})();
